"""
Lab Engine — controls ephemeral lab environments via Docker SDK.
Each lab session gets an isolated Docker network + containers.
"""
import asyncio
import logging
import os
from datetime import datetime, timezone

import docker
import docker.errors

logger = logging.getLogger("devlab.lab_engine")


class LabEngine:
    def __init__(self):
        self.client = docker.from_env()
        self.lab_timeout = int(os.getenv("LAB_TIMEOUT_SECONDS", "3600"))

    async def start_lab(self, session_id: str, scenario: dict) -> dict:
        network_name = f"devlab-session-{session_id}"
        container_ids = {}
        try:
            network = await asyncio.to_thread(self._create_network, network_name)
            logger.info(f"Created network {network_name}")

            for service_name, service_cfg in scenario.get("services", {}).items():
                container = await asyncio.to_thread(
                    self._start_container, session_id, service_name, service_cfg, network_name
                )
                container_ids[service_name] = container.id
                logger.info(f"  Started {service_name}: {container.id[:12]}")

            return {
                "session_id": session_id,
                "network_id": network.id,
                "network_name": network_name,
                "container_ids": container_ids,
                "status": "running",
            }
        except Exception as e:
            logger.error(f"Failed to start lab {session_id}: {e}")
            await self.stop_lab(session_id, container_ids, network_name)
            raise

    def _create_network(self, network_name: str):
        return self.client.networks.create(
            network_name,
            driver="bridge",
            labels={
                "devlab": "true",
                "devlab.session": network_name,
                "devlab.created_at": datetime.now(timezone.utc).isoformat(),
            },
        )

    def _start_container(self, session_id, service_name, service_cfg, network_name):
        container_name = f"devlab-{session_id[:8]}-{service_name}"
        image = service_cfg["image"]

        try:
            self.client.images.get(image)
        except docker.errors.ImageNotFound:
            logger.info(f"  Pulling {image}...")
            self.client.images.pull(image)

        # Build volumes dict from scenario config
        volumes = {}
        for vol in service_cfg.get("bind_mounts", []):
            # Format: "host_path:container_path"
            parts = vol.split(":")
            if len(parts) == 2:
                volumes[parts[0]] = {"bind": parts[1], "mode": "rw"}

        ports = {}
        for port in service_cfg.get("ports", []):
            ports[f"{port}/tcp"] = None

        container = self.client.containers.run(
            image=image,
            name=container_name,
            detach=True,
            network=network_name,
            environment=service_cfg.get("environment", {}),
            ports=ports if ports else None,
            command=service_cfg.get("command"),
            volumes=volumes if volumes else None,
            labels={
                "devlab": "true",
                "devlab.session_id": session_id,
                "devlab.service": service_name,
            },
        )
        return container

    async def stop_lab(self, session_id, container_ids, network_name):
        for service_name, container_id in container_ids.items():
            try:
                c = self.client.containers.get(container_id)
                await asyncio.to_thread(c.stop, timeout=10)
                await asyncio.to_thread(c.remove, force=True)
                logger.info(f"Removed {service_name}")
            except docker.errors.NotFound:
                pass
            except Exception as e:
                logger.warning(f"Stop {service_name}: {e}")

        try:
            n = self.client.networks.get(network_name)
            await asyncio.to_thread(n.remove)
        except docker.errors.NotFound:
            pass
        except Exception as e:
            logger.warning(f"Remove network: {e}")

    async def reset_lab(self, session_id, container_ids, network_name, scenario):
        await self.stop_lab(session_id, container_ids, network_name)
        return await self.start_lab(session_id, scenario)

    async def get_logs(self, container_id, tail=100):
        try:
            c = self.client.containers.get(container_id)
            logs = await asyncio.to_thread(c.logs, tail=tail, timestamps=True)
            return logs.decode("utf-8", errors="replace")
        except docker.errors.NotFound:
            return "[container not found — it may have exited]"

    async def get_status(self, container_ids):
        statuses = {}
        for name, cid in container_ids.items():
            try:
                c = self.client.containers.get(cid)
                c.reload()
                statuses[name] = c.status
            except docker.errors.NotFound:
                statuses[name] = "not_found"
        return statuses

    async def exec_in_container(self, container_id, command, workdir="/"):
        try:
            c = self.client.containers.get(container_id)
            result = await asyncio.to_thread(
                c.exec_run, cmd=command, workdir=workdir, demux=False
            )
            out = result.output.decode("utf-8", errors="replace") if result.output else ""
            return result.exit_code, out
        except docker.errors.NotFound:
            return 1, "[container not found]"

    async def cleanup_orphaned_labs(self):
        try:
            for c in self.client.containers.list(all=True, filters={"label": "devlab=true"}):
                try:
                    c.remove(force=True)
                    logger.info(f"Cleaned orphan: {c.name}")
                except Exception:
                    pass
            for n in self.client.networks.list(filters={"label": "devlab=true"}):
                try:
                    n.remove()
                except Exception:
                    pass
        except Exception as e:
            logger.warning(f"Cleanup failed: {e}")
