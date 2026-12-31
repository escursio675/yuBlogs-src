---
title: Anthropic's Intro to MCP
genre: Design Notes
date: 2026-12-12
summary: Reducing interface noise to let long-form writing breathe.
---


MCP is a communication layer designed to provide Claude with tools without requiring the developer to write code.

![img1](../../assets/img1.png)
_The MCP Client-Server Diagram_

Consider an app that allows the user to chat with Claude about their Github data.

![img2](../../assets/img2.png)
_Github-Claud chat app_

In this app, the user would required to create a large number of tools (eg. get_repos(), get_pull_requests()) in order to avail all of Github's functionalities, including defining schemas, functionalities, testing etc.

This is handled by the MCP, that is, the tools are orchestrated by the MCP server instead of the user-defined server. Therefore, our server code now interacts with the MCP server, which in turn interacts with Github to extract these functionalities.

![img3](../../assets/img3.png)
_MCP implementation_


**Common FAQs**
1. Who authors MCP servers?
	**Ans:** Anyone can do so. However, often at times the service provider(in our example, Github) provides and official MCP implementation. 
2. How is using an MCP different from just calling a service provider API?
	**Ans:** In the former, the server calls the MCP, which in turn defines and authorises the API calls to the service provider along with providing tool schemas + functionalities as explained previously. In the latter, our own server will author the API calls.
3. Are MCP and tool use the same thing?
	**Ans:** No, MCP servers provide tool schemas + functionalities already defined.


# MCP Client
The MCP Client is a part of the user-defined server program and provides a means of communication between the server and the MCP server.

![img4](../../assets/img4.png)
_The role of the MCP Client_

MCP is transport agnostic, ie, it can communicate through a variety of protocols. A common practice is also to run the MCP Server on the sane machine as the Client, which allows them to communicate through Standard IO. Other protocols include http, websockets etc. 

Once the connection is done, communication takes place through messages. Some common messages are `ListToolsRequest`(request for the list of tools the MCP provides) and `ListToolsResutl`(the response of the `ListToolsRequest` message). Another common pair is `CallToolRequest` and `CallToolResult` which calls a specific tool with a list of parameters and returns the result of that tool call respectively.

![img5](../../assets/img5.png)
_The MCP pipeline_

==Note: In a real-life scenario, we either built an MCP client to make use of provider functionalities defined by some MCP server OR build an MCP server to provide developers a way to utilize our services through an MCP client, and not both simultaneously.==

# Defining tools with MCP
The code along with comments is available at [https://github.com/escursio675/Anthropics_Introduction_to_MCP](https://github.com/escursio675/Anthropics_Introduction_to_MCP)

# The Server Inspector
Here are the steps to interact with the Server Inspector, which is a in-browser debugger tool, available with the Python MCP SDK

1. Make sure the Python environment is activated, refer to README.md for the same
2. Inside the project dir, run the following:
	`mcp dev mcp_server.py` 
3. Head to the address using the browser
4. The MCP Inspector GUI appears
5. Click on Connect
6. Head to the Tools Sections
7. Click on List Tools
8. Clicking on the required tool, enter the required arguments and Click on Run Tool
9. The response of the tool appears in the Inspector GUI

# Implementing a Client
The **mcp_client.py** contains the MCP Client Class, which wraps up the **Client Session**. This represents the actual connection to the MCP Server and is part of the MCP Python SDK. The cleanup code(after we are done using the MCP connection) is handled by this class.

The code along with comments is available at [https://github.com/escursio675/Anthropics_Introduction_to_MCP](https://github.com/escursio675/Anthropics_Introduction_to_MCP)

Run the code using `<uv run| python> mcp_client.py`

The `main.py` can now be run to make the CLI make use of the tools thus defined, such as editing and inspecting documents.

# Defining Resources
To understand resources, let us assume a feature in the CLI app, which allows the user to automatically fetch the document and insert it's contents into the prompt by "mentioning" the document using an '@' symbol. As an aside, typing '@' should have an autocomplete drop-down list of the available documents. This feature can be broken down to two more fundamental tasks:
1. When the user type '@' -> MCP server returns a list of documents the user may mention
2. When the user message contains a document mention -> the MCP server returns the contents of a single document

**Resources** allow the MCP server to expose some amount of data to the client. They are similar to GET requests in HTTP servers.

![img6](../../assets/img6.png)
_The Resource Pipeline, the 'docs://documents' is a URI_

There are two types of resources:
1. Direct/Static Resources: They have a static URI with no params, eg. "docs://documents"
2. Templated Resources: They have one or more params in the URI, eg. "docs://documents/{doc_id}". They are parsed by the Python SDK as arguments to the function

The code along with comments is available at [https://github.com/escursio675/Anthropics_Introduction_to_MCP](https://github.com/escursio675/Anthropics_Introduction_to_MCP)


# Accessing Resources
The `read_resource` function used is as follows:
```
async def read_resource(self, uri: str) -> Any:

result = await self.session().read_resource(AnyUrl(uri))

resource = result.content[0]
```

Consequently, the content is of the type:
![img7](../../assets/img7.png)

# Defining Prompts
To implement Prompts, we may have the following feature:
- The user can type '/' to view a list of autocompletes regarding a **command**, eg, a 'format' command that rewrites/re-formats the contents of a file into markdown syntax

The re-formating feature is already supported through a user-defined prompt, however, by explicitly developing the feature along with a prompt designed by the developer for this feature, the user can expect a better result than the prompt typically provided by the user since the prompt made by the developer has already been tested to work in a large number of scenarios.

The code along with comments is available at [https://github.com/escursio675/Anthropics_Introduction_to_MCP](https://github.com/escursio675/Anthropics_Introduction_to_MCP)

# Prompts in Client
This part includes listing all the prompts defined in the MCP server as well as get a particular prompt. This will be done inside the MCP Client.

The code along with comments is available at [https://github.com/escursio675/Anthropics_Introduction_to_MCP](https://github.com/escursio675/Anthropics_Introduction_to_MCP)

# MCP Server Primitives
 - **Tools** - These are AI controlled, ie, the AI decides when to invoke tools. In general, they are used to provide new capabilities to the AI.
 - **Resources** - These are app controlled, ie, the app calls resources and the results are also utilized by the app itself. They are used for exposing data to the app and adding context to messages.
 - **Prompts** - These are user controlled, ie, the user decides when to start a predefined workflow using a prompt