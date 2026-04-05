当前项目的本地启动方式是：

  - Docker 只启动 Postgres 和 Redis
  - 后端本机跑 FastAPI
  - 前端本机跑 Next.js

  配置来源可以看这里：
  WordStory/.env.example
  WordStory/docker-compose.yml
  WordStory/front/lib/api/client.ts

  前置条件

  - 已安装 Docker Desktop
  - 已安装 Python 3.11+
  - 已安装 Node.js
  - 在 Windows PowerShell 下操作

  第一次启动

  1. 进入后端目录。

  cd D:\Code\Zed\Year2026\Mar0312\english_agent\WordStory

  2. 准备后端环境变量。

  Copy-Item .env.example .env

  3. 打开 .env，至少确认这些值：

  - DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/wordstory
  - REDIS_URL=redis://localhost:6379/0
  - JWT_SECRET_KEY=你自己的密钥
  - LLM_API_KEY=你的真实 Key
  - LLM_API_BASE_URL=你的 provider 地址
  - LLM_MODEL=你的模型名

  4. 启动数据库和 Redis。

  docker compose up -d

  5. 准备 Python 虚拟环境。
     如果仓库里的 .venv 可直接用：

  .\.venv\Scripts\Activate.ps1

  如果没有 .venv：

  python -m venv .venv
  .\.venv\Scripts\Activate.ps1
  pip install -r requirements.txt

  6. 执行数据库迁移。

  alembic upgrade head

  7. 如果数据库里还没有单词数据，导入一次。
     这一步很重要，否则故事生成时可能没有词可选。

  python scripts/import_wordlists.py

  8. 启动后端。

  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

  后端启动后可访问：

  - API 根地址：http://127.0.0.1:8000
  - Swagger：http://127.0.0.1:8000/docs

  启动前端

  1. 新开一个 PowerShell 窗口。

  cd D:\Code\Zed\Year2026\Mar0312\english_agent\WordStory\front

  2. 如果是第一次，安装依赖。

  npm install

  3. 可选：如果后端不是跑在 127.0.0.1:8000，创建 front/.env.local：

  Set-Content .env.local "NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000"

  4. 启动前端。

  npm run dev

  前端地址：

  - http://127.0.0.1:3000

  运行后怎么验证

  1. 打开 http://127.0.0.1:3000
  2. 注册账号并登录
  3. 完成 onboarding
  4. 进入设置页 /settings
  5. 填写 API Base URL、API Key、模型
  6. 去 /story/create 测试生成故事

  日常开发时的最简启动
  如果依赖已经装好、数据也已经导入过，以后通常只要：

  终端 1：

  cd D:\Code\Zed\Year2026\Mar0312\english_agent\WordStory
  docker compose up -d
  .\.venv\Scripts\Activate.ps1
  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

  终端 2：

  cd D:\Code\Zed\Year2026\Mar0312\english_agent\WordStory\front
  npm run dev

  停止

  - 停前后端：各自终端里 Ctrl+C
  - 停数据库和 Redis：

  cd D:\Code\Zed\Year2026\Mar0312\english_agent\WordStory
  docker compose down

  常见补充

  - 改了数据库模型后，要重新跑：

  alembic upgrade head

  - 只做前端检查，不必启动后端：

  npm run lint
  npx tsc --noEmit
  npm run build
