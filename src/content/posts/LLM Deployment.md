---
title: LLM Deployment
genre: Essays
date: 2026-12-18
summary: Why the best tools step out of the way.
---

#aiML 
# Running LLMs Locally with Ollama & Docker

> Prerequesites include Docker, Docker Compose and Ollama image(ollama/ollama)

==Note: It is important that Ollama on the host system must not be running to prevent port conflicts==

# Docker

`docker run -d -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama`

### Key Flags Breakdown

- **`-d`**: Runs the container in detached mode (in the background).
- **`-v ollama:/root/.ollama`**: Mounts a volume so downloaded models persist when the container stops or restarts.
- **`-p 11434:11434`**: Maps the default Ollama API port to your host machine.
- **`--name ollama`**: Assigns a readable name to the container for easier management.

In case of ROCm,
`docker run -d --device /dev/kfd --device /dev/dri -v ollama:/root/.ollama -p 11434:11434 --name ollama ollama/ollama:rocm`

- **Image Tag:** `ollama/ollama:rocm` uses your existing local AMD image.
- **GPU Devices:** Added `--device /dev/kfd --device /dev/dri` to give the container access to your AMD GPU hardware interface. Without these flags, ROCm cannot utilize GPU acceleration.
## Commands
- `docker exec -it ollama ollama list` to run the `ollama list` command within docker, alternatively we can use the first three characters of the container ID
- `docker images` to check all images present
- `docker ps` to check the running containers, use `docker ps -a` to view all containers
- `docker start ollama` to start the container
- `docker stor ollama` to stop the container
- `docker logs <container-name>` to get the logs of the container

## Accessing in Python
```
!pip install -q -U ollama
```

```py
from ollama import Client

client = Client(
	host = "http://localhost:11434"
)

response = client.chat(
	model = "gemma2:2b",
	messages = [
		{
			"role": "system",
			"content": "You are a helpful chat assistant"
		},
		{
			"role": "user",
			"content": "What is Deep Learning?"
		}
	],
	stream = True
	
)

for chunk in response:
	print(chunk["message"]["content"], end = "", flush = True)
```

==Note: The code throws an error if the container is not running, unless the model also exists on the host==

# Launching AWS EC2 instance

>Prerequisites including identifying GPU instances, ensuring service quotas are available for VCPUs and ensuring we have the permission to use for EC2 instance(s)

1. Head to console and EC2 instance
2. Click on Launch instance
	1. Name the instance
	2. Choose the OS and choose the AMI with GPU PyTorch to get preinstalled Nvidia drivers
	3. Choose g5.xlarge for instance type
	4. Use a key pair to connect to the instance
	5. Set SSH IP
	6. Allow inbound and outbout HTTP requests
	7. Set storage(~100GB)
	8. Launch
3. Open the launched instance
4. Click connect
	1. Go the SSH Client tab
	2. Run the `chmod` command on the the key-pair file
	3. Runn the SSH command to connect
5. We now see the EC2 instance terminal
6. Recheck and allow SSH protocol within the inbound rules in the security groups page of the instance if the SSH is not allowed(along with the Ollama port)
7. Use `exit` command to exit the instance
8. Use the "terminate instance" option in the EC2 instances page to stop the instance

# Deploying Ollama LLMs on EC2 with Docker
This section combines the processes of the previous sections "Launching AWS EC2 instance" and "Running LLMs Locally with Ollama & Docker".

To make the Ollama model in the instance accessible from outside the instance, we add an Inbound TCP rule on Ollama's port(11434).

On a Jupyter Notebook,

```bash
!pip install -q -U ollama
```

```py
from ollama import Client

client = Client(
	host = "http://<EC2-public-IP>:11434"
	# the public IP is available in the instance summary page
)

response = client.chat(
	model = "gemma2:2b",
	messages = [
		{
			"role": "system",
			"content": "You are a helpful chat assistant"
		},
		{
			"role": "user",
			"content": "What is Deep Learning?"
		}
	],
	stream = True
	
)

for chunk in response:
	print(chunk["message"]["content"], end = "", flush = True)
```


# High Performance Serving on vLLM on EC2

As models get larger, the models are required to be run faster and more efficiently. For this purpose, vLLMs are used. They can handle large batches of requests, improve memory usage and improve throughput and latency, making them production-ready.

[vLLM Docs](https://docs.vllm.ai/en/latest/getting_started/quickstart/)

The steps are largely as follows:

1. Install uv
2. Create an environment, activate it and install vLLM
3. Use OpenAI-Compatible Server protocol with the IP set to either the localhost or the EC2 public IP(present in the vLLM Docs)
4. Run modesl using `vllm run <model name>`(the model will be pulled if not present)
5. The vllm models usually run on port 8000
6. Add the Custom TCP inbound rule on port 8000
7. Accessing is as follows(using the OpenAI library):

```bash
!pip install -q openai
```

```py
from openai import OpenAI

client = OpenAI(
	base_url = "http://<EC2-public-IP>:8000/v1"
	API_KEY = "EMPTY"
)

chat_completion = client.chat.completion.create(
	messages = [
		{
			"role": "user",
			"content": "What is Deep Learning?"
		}
	],
	model = "<model-name>"
	
)

print(chat_completion.choices[0].message.content)
```

Similarly, the models can be acessed using LangChain instead of OpenAI.

# Serve Local LLMs using FastAPI
Exposing the model via RESTful APIs is how applications are interfaced with the local LLMs. This include frontend integration. This also allows for the addition of authentication, logging, scalability and even chaining with other services like DBs etc. 

requirements.txt
```
fastapi==0.116.1
uvicorn==0.35.0
ollama==0.5.3
pydantic==2.11.7
python-dotenv==1.1.1
```

.env
```
OLLAMA_HOST=http://localhost:11434
```

main.py
```py
import os
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel
from dotenv import load_dotenv
from ollama import Client

# Load environment vairables from .env file
load_dotenv()
OLLAMA_HOST = os.getenv("OLLAMA", "http://localhost:11434")

client = Client(host=OLLAMA_HOST)

app = FastAPI(title="Ollama FastAPI")

#schemas
Role = Literal("system", "user", "assistant")

class Message(BaseModel):
	role: Role
	content: str
	

class ChatRequest(BaseModel):
	model: str = "gemma2:2b"
	messages: List[Message]
	
class ChatResponse(BaseMode):
	response: str
	model: str
	
# routes
@app.post("/chat", response_model = ChatResponse)
def chat(request: ChatResponse):
	try:
		result = client.chat(
			model = request.mode,
			message = [m.model_dump() for m in request.messages]
			stream = False
		)
		
		return ChatResponse(
			response = result["message"]["content"],
			model = result.get("model", request.model)
		)
	except Exception as e:
		return ChatResponse(response=f"[error] {e}",model=request.model)
```

==Note: Schema creation is very important using the Pydantic BaseModel as it allows us to have standard input/output given to and accepted by the model==

To run this application, use `uvicorn main:app`. Ollama must be running in the host url.