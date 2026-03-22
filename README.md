# DevLab — Local DevOps/MLOps Lab Platform

A production-grade, local-first lab platform for DevOps, MLOps, AIOps,
GitOps, DevSecOps, Cloud, and Cloud Security training.

## Quick Start

```bash
# 1. Prerequisites: Docker + Docker Compose v2
docker --version        # >= 24.0
docker compose version  # >= 2.20

# 2. Start the platform
make up

# 3. Open browser
open http://localhost:8080

# 4. API docs (FastAPI auto-generated)
open http://localhost:8080/api/docs
```

## Commands

| Command          | What it does                          |
|------------------|---------------------------------------|
| `make up`        | Build + start all services            |
| `make down`      | Stop (keep data)                      |
| `make reset`     | Stop + wipe all volumes (clean slate) |
| `make logs`      | Tail all service logs                 |
| `make logs-be`   | Tail backend only                     |
| `make logs-fe`   | Tail frontend only                    |
| `make ps`        | Show container status                 |
| `make clean-labs`| Remove orphaned lab containers        |

## Architecture

```
Browser (port 8080)
  └── Nginx (reverse proxy)
        ├── /api/*     → FastAPI backend  (port 8000)
        └── /*         → React frontend   (port 5173)

FastAPI
  ├── Lab Engine    → Docker SDK (spins ephemeral lab containers)
  ├── Scenario Engine → Loads /scenarios/**/*.yaml
  └── Eval Engine   → Runs checks against live containers

Storage
  ├── PostgreSQL  (users, lab sessions, progress)
  └── Redis       (session state, pub/sub for logs)
```

## Adding Scenarios

Create `/scenarios/{track}/{slug}/scenario.yaml`:

```yaml
title: "Fix a broken CI/CD pipeline"
description: "Jenkins is failing — find and fix the issue"
difficulty: beginner
duration_minutes: 30
tags: [jenkins, ci-cd, debugging]
objectives:
  - Identify why the Jenkins build is failing
  - Fix the Dockerfile syntax error
  - Re-run the pipeline to success
tasks:
  - id: t1
    title: "Read the failure logs"
    description: "Check Jenkins build output for the error"
  - id: t2
    title: "Fix the Dockerfile"
    description: "Correct the broken instruction on line 8"
hints:
  - "Check the Jenkins build console output — it will tell you the exact line"
  - "Look at the Dockerfile carefully — is there an invalid instruction?"
lab:
  services:
    app:
      image: python:3.11-slim
      command: ["sh", "-c", "echo 'App started' && sleep infinity"]
eval_checks:
  - name: "App container is running"
    type: container_healthy
    service: app
```

## Project Structure

```
devlab/
├── backend/          FastAPI app + engines
│   ├── api/          Route handlers
│   ├── engines/      Lab, Scenario, Eval engines
│   └── models/       SQLAlchemy models
├── frontend/         React + Vite
│   └── src/
│       ├── components/  UI components
│       ├── api/         Typed API client
│       └── store/       Zustand state
├── scenarios/        YAML scenario packs
├── nginx/            Reverse proxy config
└── postgres/         DB init scripts
```
