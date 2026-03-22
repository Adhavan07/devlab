.PHONY: up down reset logs ps build clean-labs

up:
	docker compose up -d --build
	@echo ""
	@echo "✅  DevLab is starting..."
	@echo "    Dashboard → http://localhost:8080"
	@echo "    API Docs  → http://localhost:8080/api/docs"

down:
	docker compose down

reset:
	docker compose down -v --remove-orphans
	@echo "🔄 Reset done. Run: make up"

logs:
	docker compose logs -f

logs-%:
	docker compose logs -f $*

ps:
	docker compose ps

clean-labs:
	docker ps -a --filter "name=devlab-session-" --format "{{.ID}}" | xargs -r docker rm -f
	docker network ls --filter "name=devlab-session-" --format "{{.ID}}" | xargs -r docker network rm
