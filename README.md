# WordStory

WordStory 是一个“通过故事学单词”的全栈项目：后端负责词库、生成、测验与复习逻辑，前端提供从 onboarding 到阅读、测验、复习、统计的完整学习流程。

## 项目结构

```text
WordStory/
├─ app/                  # FastAPI 后端
├─ tests/                # 后端测试
├─ scripts/              # 数据导入脚本
├─ front/                # Next.js 前端
├─ docker-compose.yml    # Postgres + Redis
├─ pyproject.toml
└─ README.md
```

## 技术栈

- 后端：FastAPI + SQLAlchemy + Alembic + PostgreSQL + Redis
- 前端：Next.js (App Router) + React + TypeScript + Tailwind CSS

## 本地启动（推荐）

当前推荐模式：

- Docker 仅启动 `Postgres` 和 `Redis`
- 后端在本机运行 `FastAPI`
- 前端在本机运行 `Next.js`

### 1) 准备环境

- Docker Desktop
- Python 3.11+
- Node.js 20+

### 2) 配置后端环境变量

在仓库根目录（`WordStory/`）执行：

```powershell
Copy-Item .env.example .env
```

然后编辑 `.env`，确认至少以下变量：

```env
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/wordstory
REDIS_URL=redis://localhost:6380/0
JWT_SECRET_KEY=your-secret-key
LLM_API_KEY=your-llm-api-key
LLM_API_BASE_URL=https://api.openai.com/v1
LLM_MODEL=gpt-4o
```

说明：`docker-compose.yml` 当前把 Redis 映射为 `6380:6379`，所以本机访问应使用 `6380`。

### 3) 启动数据库与缓存

```powershell
docker compose up -d
```

### 4) 安装后端依赖

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

如果 `.venv` 已存在，直接激活后执行 `pip install -r requirements.txt` 即可。

### 5) 执行数据库迁移

```powershell
alembic upgrade head
```

### 6) 导入词库数据（首次强烈建议）

```powershell
python scripts/import_wordlists.py
```

如果不导入词库，故事生成时可能因无词可选而效果异常。

### 7) 启动后端

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

后端访问地址：

- API 根地址：`http://127.0.0.1:8000`
- Swagger：`http://127.0.0.1:8000/docs`

### 8) 启动前端

新开一个终端，进入 `front/`：

```powershell
cd front
npm install
npm run dev
```

前端默认地址：`http://127.0.0.1:3000`

如需改前端 API 地址，在 `front/.env.local` 添加：

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

## 首次使用流程（产品视角）

1. 打开 `http://127.0.0.1:3000`
2. 注册并登录
3. 完成 onboarding
4. 进入 `/settings` 配置 LLM（API Base URL、API Key、模型）
5. 进入 `/story/create` 生成故事并开始学习

## 开发常用命令

在 `WordStory/` 根目录：

```powershell
docker compose up -d
docker compose down
alembic upgrade head
python scripts/import_wordlists.py
pytest tests/ -v
```

在 `WordStory/front/`：

```powershell
npm run dev
npm run lint
npm run build
```

## 测试说明

- 后端测试位于 `tests/`，使用 `pytest`
- 已在 `pyproject.toml` 配置默认参数，禁用 `cacheprovider`，避免某些 Windows 环境产生 `pytest-cache-files-*` 临时目录残留

## 常见问题

### 1) Redis 连不上

如果你使用本仓库 `docker-compose.yml`，请确认 `.env` 中是：

```env
REDIS_URL=redis://localhost:6380/0
```

### 2) 故事生成失败

优先检查：

- `/settings` 是否配置了可用的 LLM API Base URL / API Key / Model
- 后端 `.env` 是否配置了可用的 LLM 参数

### 3) 有接口但没有可学词汇

确认已执行：

```powershell
python scripts/import_wordlists.py
```

## 推送到 GitHub 前检查清单

- `.env`、本地密钥、私有 URL 未提交
- `pytest tests/ -v` 可通过
- `front` 下 `npm run lint` 可通过
- README 中命令与端口与实际配置一致
