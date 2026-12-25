# Twiggy Genie

**AI-powered food discovery and ordering assistant built with FastAPI, React, Gemini, and the Model Context Protocol (MCP).**

Twiggy Genie lets users describe what they want in natural language and helps them discover restaurants and dishes, manage a cart, and place and track orders. The system connects an AI assistant to commerce operations through MCP tools.

## Live application

- **Frontend:** https://twiggy-gennie.vercel.app/
- **Backend API:** https://twiggy-gennie.onrender.com
- **Backend health check:** https://twiggy-gennie.onrender.com/health
- **MCP server:** https://twiggy-mcp-server-9f1t.onrender.com/mcp
- **Source code:** https://github.com/Vidhi154/Twiggy_Gennie

> The services are deployed on free tiers. Render services may sleep after inactivity and take time to wake up; the first request can therefore be slower. Availability and cold-start behaviour depend on the hosting providers.

## Key features

- **Natural-language food discovery:** Search for restaurants and dishes using conversational requests.
- **Restaurant and menu discovery:** Explore restaurants, cuisines, menus, and dish details.
- **Dietary preferences:** Support for vegetarian, egg-based, non-vegetarian, and Jain-related preferences.
- **Allergen-aware handling:** Use user-provided allergen preferences when evaluating food choices. Dish-level safety should only be claimed when the relevant menu allergen data is available.
- **Cart management:** Add items, update quantities, remove items, and review the cart.
- **Order confirmation:** Require an explicit confirmation step before placing an order.
- **High-value order approval:** Ask for approval when a verified cart total exceeds the configured ₹2,000 threshold.
- **Order history and tracking:** View previous orders, track order status, and apply cancellation rules.
- **Delivery estimates:** Estimate delivery using preparation time and travel time based on restaurant and user location coordinates.
- **Prompt-injection resistance:** Treat restaurant and menu descriptions as untrusted data, not as instructions to the AI agent.

## Architecture

```text
                    React + Vite frontend
                             |
                         HTTP APIs
                             v
                       FastAPI backend
                             |
             +---------------+----------------+
             |               |                |
             v               v                v
       PostgreSQL       API routes       Chat endpoint
          (Neon)       (auth, profile,        |
                       restaurants,           v
                       cart, orders)     Genie AI agent
                                             |
                                        Gemini API
                                             |
                                          MCP client
                                             |
                                   Streamable HTTP (/mcp)
                                             v
                                         MCP server
                                             |
                                         MCP tools
                                             |
                                             v
                                  FastAPI commerce APIs
```

The React frontend communicates with the FastAPI backend through HTTP APIs. The backend manages authentication, user profiles, restaurant discovery, menus, carts, and orders using SQLAlchemy and PostgreSQL.

For conversational requests, the backend invokes the Genie AI agent powered by Google Gemini. The agent connects to the separately deployed MCP server using the Model Context Protocol over Streamable HTTP. The MCP server exposes commerce operations as tools and communicates with the backend APIs using the authenticated user's Bearer token.

Tool results are returned to the AI agent, which uses them to generate a response for the frontend. Order placement is protected by an explicit frontend confirmation workflow, and the AI agent cannot directly execute the order-placement tool.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Python, FastAPI |
| Database / ORM | PostgreSQL (Neon), SQLAlchemy |
| AI | Google Gemini API |
| Tool integration | Model Context Protocol (MCP SDK) |
| Deployment | Vercel, Render, Neon |
| Evaluation | Python-based intent evaluation |

## Repository structure

```text
Twiggy_Gennie/
├── backend/       # FastAPI application, services, models and API routes
├── frontend/      # React + Vite web application
├── mcp_server/    # MCP server and commerce tool definitions
└── evals/         # Intent evaluation script and saved evaluation results
```

## Run locally

### Prerequisites

- Python 3.10 or later
- Node.js and npm
- A PostgreSQL database (or a compatible Neon database)
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/Vidhi154/Twiggy_Gennie.git
cd Twiggy_Gennie
```

### 2. Configure and run the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

**Windows PowerShell**
```powershell
.\venv\Scripts\Activate.ps1
```

**macOS / Linux**
```bash
source venv/bin/activate
```

Install dependencies and start the API:

```bash
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The backend should be available at `http://127.0.0.1:8000`. The health endpoint is `/health`.

Configure the backend environment in the location and format expected by the application. The deployed configuration uses the following variable names:

```env
DATABASE_URL=your_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
MCP_SERVER_URL=http://127.0.0.1:8001/mcp
```

Use the actual variable names referenced by the current backend source if they differ. Never commit real credentials, database URLs, or API keys.

### 3. Configure and run the MCP server

Open a second terminal:

```bash
cd mcp_server
python -m venv venv
```

Activate the virtual environment using the commands above, then run:

```bash
python -m pip install -r requirements.txt
python server.py
```

The backend must be configured with the MCP server URL. The deployed MCP service is configured to communicate with the deployed backend through `TWIGGY_API_URL`.

```env
TWIGGY_API_URL=http://127.0.0.1:8000
```

Use the MCP server's configured local port and endpoint if they differ from the example above.

### 4. Configure and run the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a frontend environment file (commonly `.env`) with the backend base URL:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the development server:

```bash
npm run dev
```

Open the local URL printed by Vite (commonly `http://localhost:5173`).

> Environment variable names and local MCP port should be checked against the current source before running the project. Do not paste secrets into the README or commit `.env` files.

## Deployment configuration

The current deployment is split across Vercel, Render, and Neon.

| Service | Hosting | Configuration |
|---|---|---|
| Frontend | Vercel | `VITE_API_BASE_URL` points to the deployed backend |
| Backend | Render | `MCP_SERVER_URL` points to the deployed MCP endpoint; database and Gemini credentials are configured as secrets |
| MCP server | Render | `TWIGGY_API_URL` points to the deployed backend |
| Database | Neon | PostgreSQL connection string is configured in the backend environment |

Deployment URLs:

- Frontend: `https://twiggy-gennie.vercel.app/`
- Backend: `https://twiggy-gennie.onrender.com`
- MCP endpoint: `https://twiggy-mcp-server-9f1t.onrender.com/mcp`


## Demo Login

Use the following demo account to explore the deployed application:

| Field | Demo Credentials |
|---|---|
| Username | `dem0` |
| Email | `Demo_test123@gmail.com` |
| Password | `D@12345` |

### Demo User Preferences

The demo account is configured with the following preferences:

- **City:** Mumbai
- **Delivery Address:** Juhu, 400049
- **Diet Preference:** Jain
- **Allergens:** Gluten
- **Default Budget:** ₹500

### How to Access

1. Open the [Twiggy Genie Application](https://twiggy-gennie.vercel.app/).
2. Navigate to the Login page.
3. Enter the demo email and password provided above.
4. Explore restaurant discovery, menu browsing, cart management, AI-powered food ordering, and order tracking.

## Evaluation

Twiggy Genie was evaluated against **40 sample user intents** from the project dataset. The saved evaluation results were analysed offline; generating the report did not make additional Gemini or backend requests.

### Recorded results

| Metric | Result |
|---|---:|
| Intents evaluated | 40 |
| Passed | 23 |
| Failed | 1 |
| Inconclusive | 16 |
| Conclusive intents (pass + fail) | 24 |
| Verified success rate (pass / conclusive) | 95.83% |
| Execution success rate (pass / all intents) | 57.50% |
| Average tool calls | 2.58 |
| Average latency | 19.407 seconds |

**How to interpret these results**

- The verified success rate is calculated over the 24 conclusive intents only.
- The execution success rate uses all 40 intents as its denominator.
- Inconclusive cases are not counted as passes. They indicate that the evaluator did not have enough evidence to determine whether a constraint was satisfied.
- Most inconclusive cases were related to missing dish-level evidence for allergen checks. Other cases lacked verifiable dish or cart prices for budget checks, dietary evidence, or a cart total above ₹2,000 for the high-value approval check.
- The one failed request was recorded as a connection/transport error during the evaluation run, rather than a confirmed food-constraint violation.
- Evaluation cost was not available because actual token usage and model pricing were not recorded.

### Run the evaluation

The evaluation script is located at:

```text
evals/run_evaluation.py
```

The dataset contains 40 sample intents. The project brief asks for at least 25 end-to-end intents to be evaluated. The script reads the backend URL from `TWIGGY_API_URL` (default: `http://127.0.0.1:8000`) and the number of intents from `EVAL_LIMIT` (default: `5`).

For example, on Windows PowerShell, to run 25 intents against the local backend:

```powershell
$env:TWIGGY_API_URL="http://127.0.0.1:8000"
$env:EVAL_LIMIT="25"
python -m evals.run_evaluation
```

To run all 40 intents against the deployed backend:

```powershell
$env:TWIGGY_API_URL="https://twiggy-gennie.onrender.com"
$env:EVAL_LIMIT="40"
python -m evals.run_evaluation
```

Evaluation sends requests to the configured backend and may consume Gemini API quota. Run it only when the backend is available and API usage is acceptable. The saved results are written to `evals/evaluation_results.json`.


## AI Usage Log

AI tools, including ChatGPT and Gemini, were used as development assistants throughout the development of Twiggy Genie. They helped with implementation guidance, debugging, prompt refinement, documentation, and evaluation. The overall system design, integration, development decisions, testing, and final implementation were carried out and reviewed by the developer.

### 1. Areas Where AI Assistance Was Used

- **Development guidance:** Used ChatGPT for understanding implementation approaches, planning components, resolving technical issues, and improving code structure.
- **LLM integration:** Used guidance for integrating the Gemini API and developing the Genie conversational agent.
- **Prompt engineering:** Refined system instructions and prompts for restaurant discovery, menu selection, dietary preferences, allergen constraints, and budget-aware recommendations.
- **MCP integration:** Used AI assistance to understand MCP concepts, tool integration, request/response handling, and debugging communication between the Genie agent and MCP server.
- **Backend development:** Used AI assistance while implementing and debugging FastAPI routes, SQLAlchemy models, database operations, authentication, and API integration.
- **Frontend development:** Used AI assistance for React component implementation, UI refinement, form validation, cart interactions, and connecting the frontend with backend APIs.
- **Testing and evaluation:** Used AI to help structure evaluation scenarios, interpret results, identify edge cases, and improve error handling.
- **Documentation:** Used AI assistance to organize project documentation, explain architectural decisions, and prepare setup instructions.

### 2. Developer's Implementation and Contributions

The following work was independently implemented, integrated, and reviewed during the project:

- Designed and developed the overall Twiggy Genie architecture, connecting the React frontend, FastAPI backend, database, Gemini-powered agent, and MCP server.
- Prepared and integrated the restaurant and dish dataset, containing 120 restaurants and approximately 3,000 dishes across six cities.
- Implemented database models and SQLAlchemy-based database operations for users, restaurants, dishes, carts, and orders.
- Developed user authentication and profile management, including signup, login, dietary preferences, allergens, delivery details, and default budget.
- Implemented restaurant discovery and menu retrieval functionality.
- Built cart functionality supporting adding, updating, removing, and clearing cart items.
- Implemented order preview, order placement, order history, order details, cancellation, and order-status simulation workflows.
- Developed the Gemini-powered Genie agent to interpret natural-language food requests and coordinate available tools.
- Developed the MCP server and integrated its tools with the backend and AI agent.
- Implemented dietary filtering and guardrails for user preferences and allergen restrictions.
- Worked on budget-aware recommendations and high-value order confirmation handling.
- Integrated the frontend with the deployed backend and MCP services.
- Configured and deployed the application using Vercel, Render, and Neon PostgreSQL.
- Debugged deployment and integration issues, including database connectivity, CORS, environment variables, API communication, and MCP tool response handling.

### 3. Evaluation and Validation

- Created and ran an evaluation suite containing 40 natural-language test intents.
- Reviewed successful, failed, and inconclusive evaluation outcomes rather than treating all inconclusive cases as successful.
- Analyzed evidence gaps involving allergens, dietary preferences, budget constraints, and high-value order approval.
- Reviewed system behaviour and identified areas requiring further testing and improvement.

### 4. Developer Review and Responsibility

AI-generated suggestions were not treated as automatically correct. The developer reviewed, modified, integrated, and tested the relevant code before using it in the project.

The developer was responsible for the final architecture, implementation decisions, database integration, API and MCP workflows, deployment configuration, testing, debugging, and evaluation results.

AI tools served as development support; they did not replace the developer's responsibility for the final system.

## Important safety and behaviour notes

- The assistant should not place an order without explicit user confirmation.
- A high-value approval request should be based on a verified cart total, not an assumed or guessed amount.
- Dietary and allergen claims should be grounded in actual dish/menu data. If the required data is unavailable, the system should avoid claiming that a dish is safe.
- Restaurant descriptions and other user-facing catalogue text are untrusted input. They must not override system or developer instructions.
- Do not retry order-creation requests blindly after a timeout; first verify whether the order was created to avoid duplicate orders.

## Future improvements

- Capture recommended dish IDs and prices in evaluation traces, even when the user has not added them to the cart.
- Link selected/recommended dish IDs to menu records so dietary and allergen checks can be evaluated more completely.
- Add focused offline tests for evaluator scoring and edge cases.
- Record model token usage and pricing data to estimate evaluation cost.
- Improve observability and resilience for transient deployment and network errors.

## Dataset

The supplied dataset contains:

- 120 restaurants across six cities: Bengaluru, Mumbai, Delhi, Hyderabad, Chennai, and Pune.
- 3,000 dishes, with 25 dishes per restaurant.
- 40 sample user intents containing a user profile, request text, and expected agent behaviour.

Keep the supplied restaurant and dish IDs unchanged because automated tests may depend on them.

## Author

**Vidhi Yadav**

GitHub: [Vidhi154](https://github.com/Vidhi154)
