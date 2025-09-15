**Welcome to AI Chat application called NoodleAI developed by Mert Arinci.**

NoodleAI is using Python backend and exposing routes with FastAPI. It's a session based chatbot application. On frontend, application uses NextJS for type safety, enhanced routing and authentication capabilities. Main features of the application are:

# NextJS Frontend

1. Fully functioning, token based, secure and fast Better Auth authentication flow.
2. Personalized AI chats only for user. (Works like modern GPTs such as ChatGPT and Claude etc.)
3. Chat history with timestamps. All stored in PostgreSQL database.
4. Enchanced UI experience with Tailwind and shadcn components.
5. Dashboard and indicators for your previous chats, total chats, total messages and avarage messages.
6. Routes such as (/) Homepage (more like landing page), (/dashboard) Dashboard, (/chat/...) for every single chat session.

# Python FastAPI Backend

1. Small (under 1B context) language model called Qwen3-0.6B used in this project. Small yet strong model.
2. Chat session, chat context remembering model, reasoning model and PostgreSQL database integration.
3. Esential routes such as /health and /session included exposed with FastAPI.
4. Model is running on CPU since it's really a small model and most of the computers can handle.

# Containerize to Docker

1. Project fully containerized and ready to use with few commands.

Disclaimer and Notes: Since application use small LLM model (Under 1B context window) sometimes unexpected generations can happen. The model has been fine-tuned in a short time period, but its capabilities are still limited due to its small size. I tested other models as well but ended up with Qwen3-0.6B with a context window below 1B (small) because reasoning capability and accuracy of such a model. Since this is a small project, to keep resource management in a low side, some late responses expected in this prototype. I kept the .env file intentionally to containerize it with environment variables.

# How to install and run?

In this folder, you can find two docker images in .tar folders. You can load/install these containers via following commands, please wait a couple of minutes after setting up backend because language model has to be downloaded:

# Load Docker images

docker load -i noodle-backend.tar
docker load -i noodle-client.tar

There are two ways to start application after loading containers in your Docker. Please be sure 3000 and 8000 ports are not in use.

1. You can run following commands to run docker containers seperately. (Recommended only for this project)

# Run containers separately (Recommended)

docker run -d --name noodle-backend -p 8000:8000 noodle-backend:latest (or name of the container)
docker run -d --name noodle-client -p 3000:3000 noodle-client:latest (or name of the container)
