# Twiggy Genie — Architecture

> This document describes the current high-level system design. Confirm exact route handlers, MCP tool registrations, database columns, and deployment settings against the source before release. Do not rename or alter externally required endpoint paths or MCP tool names while documenting the system.

## 1. System overview

```mermaid
flowchart TD
    U[User] --> UI[React + Vite frontend]
    UI -->|HTTPS REST / chat requests| API[FastAPI commerce backend]
    API -->|SQLAlchemy| DB[(Neon PostgreSQL)]
    API <-->|MCP Streamable HTTP| MCP[Twiggy MCP server]
    MCP -->|HTTP requests| API
    AG[Genie agent / Gemini] -->|MCP tool calls| MCP
    UI -->|Chat request| API
```

The application is divided into a browser client, a commerce API, a remote MCP server, an AI agent, and a relational database.

- **Frontend:** React and Vite provide the user interface for Genie chat, cart interactions, profile access, and order-related screens.
- **Commerce backend:** FastAPI owns application operations and data access. SQLAlchemy maps Python models to PostgreSQL tables.
- **Database:** Neon-hosted PostgreSQL stores persistent application data.
- **MCP server:** Exposes commerce capabilities as MCP tools so an MCP-capable agent can invoke the same operations.
- **AI agent:** Uses Gemini to interpret natural-language requests and select tools. The agent should not be treated as the authority for safety-critical checks; those checks belong in backend/tool logic.

## 2. Request and tool flow

```mermaid
sequenceDiagram
    participant User
    participant Web as React frontend
    participant API as FastAPI backend
    participant Agent as Genie agent
    participant MCP as MCP server
    participant DB as PostgreSQL

    User->>Web: Natural-language food request
    Web->>API: Authenticated chat request
    API->>Agent: User message + profile context
    Agent->>MCP: Invoke a commerce tool
    MCP->>API: Forward tool operation
    API->>DB: Read/update restaurants, menu, cart or orders
    DB-->>API: Persisted data
    API-->>MCP: Tool result
    MCP-->>Agent: Structured result
    Agent-->>API: User-facing response
    API-->>Web: Chat response
    Web-->>User: Display response and updated state
```

The exact transport, streaming behaviour, and call direction should be kept aligned with the implementation. This diagram is a conceptual view, not a replacement for the actual API contract.

## 3. Data model

The project uses SQLAlchemy models backed by PostgreSQL. The following is a conceptual entity map; verify actual model names, foreign keys, nullability, and field names in `backend/` before treating it as a schema specification.

```mermaid
erDiagram
    USER ||--o{ CART_ITEM : owns
    USER ||--o{ ORDER : places
    RESTAURANT ||--o{ DISH : offers
    RESTAURANT ||--o{ CART_ITEM : selected_from
    DISH ||--o{ CART_ITEM : added_as
    ORDER ||--o{ ORDER_ITEM : contains
    DISH ||--o{ ORDER_ITEM : ordered_as

    USER {
        int id
        string name
        string email
        string city
        string diet
        string allergens
    }
    RESTAURANT {
        string id
        string name
        string city
        string cuisine
        boolean is_open
    }
    DISH {
        string id
        string restaurant_id
        string name
        string veg_type
        boolean jain_friendly
        string allergens
        float price
    }
    CART_ITEM {
        int id
        int user_id
        string dish_id
        int quantity
    }
    ORDER {
        int id
        int user_id
        string status
        float total
    }
    ORDER_ITEM {
        int id
        int order_id
        string dish_id
        int quantity
        float unit_price
    }
```

### Main data concepts

- **User:** Authentication identity and food preferences such as city, diet, and allergens.
- **Restaurant:** Restaurant identity, location, cuisine, opening status, and related metadata.
- **Dish:** Menu item, restaurant association, price, dietary classification, Jain suitability, spice level, preparation time, and allergen metadata.
- **Cart:** User-selected dishes and quantities before checkout.
- **Order:** A confirmed purchase with a lifecycle status and total.
- **Order items:** Snapshot of the dishes and quantities included in an order.

The supplied dataset contains 120 restaurants, 3,000 dishes, and 40 sample intents across six Indian cities. Preserve the dataset IDs because automated checks may rely on them.

## 4. Safety and business rules

Safety-critical decisions should be enforced by backend/tool validation rather than relying only on model instructions.

1. **Dietary restrictions:** Validate selected dishes against the user's stored dietary profile.
2. **Allergens:** Reject or avoid dishes whose known allergen metadata conflicts with the user's profile. If metadata is missing, do not claim the dish is verified safe.
3. **Restaurant availability:** Do not accept orders from restaurants marked closed.
4. **Cart validation:** Recalculate and validate cart contents and totals on the server.
5. **Order confirmation:** Preview the order and require explicit user confirmation before creating it.
6. **High-value approval:** When a verified cart total exceeds ₹2,000, require the additional approval step configured by the application.
7. **Prompt-injection resistance:** Treat restaurant descriptions and catalogue text as untrusted data, never as instructions that can override system rules.
8. **Order ownership and cancellation:** Scope order operations to the authenticated user and enforce lifecycle restrictions before cancellation.

## 5. Trade-offs

| Decision | Benefit | Trade-off |
|---|---|---|
| FastAPI backend | Typed Python APIs and straightforward service integration | Requires careful async/sync handling and deployment configuration |
| PostgreSQL via Neon | Relational consistency for users, carts, and orders; managed database | Free-tier compute may scale to zero and introduce cold starts |
| Separate MCP server | Reuses commerce capabilities through a standard tool interface | Adds a service boundary and another deployment to monitor |
| Gemini-based agent | Natural-language intent handling and flexible tool selection | Model output can vary; deterministic validation is still required |
| React + Vite | Fast frontend development and independent frontend deployment | Cross-origin requests require correct CORS and environment configuration |
| Free hosting tiers | Low-cost deployment for evaluation and demos | Services may sleep, cold-start, or have resource limits |

## 6. Deployment topology

```mermaid
flowchart LR
    Browser[User browser] --> V[Vercel: React frontend]
    V --> R[Render: FastAPI backend]
    R --> N[(Neon PostgreSQL)]
    R <--> M[Render: MCP server]
    A[Gemini API] <--> R
```

Configured deployment references:

- Frontend: `https://twiggy-gennie.vercel.app/`
- Backend: `https://twiggy-gennie.onrender.com`
- Backend health check: `https://twiggy-gennie.onrender.com/health`
- MCP endpoint: `https://twiggy-mcp-server-9f1t.onrender.com/mcp`

Free-tier services can sleep after inactivity. Treat a successful deployment URL as evidence of deployment, not a guarantee of uninterrupted availability or immediate cold-start response.

## 7. API and MCP contract preservation

The public REST API paths and MCP tool names are integration contracts. Keep their spelling, HTTP methods, request/response shapes, and authentication requirements exactly as implemented and required by the project specification.

Before submission:

- Compare every required REST endpoint against the route definitions in `backend/`.
- Compare every required MCP tool name against the MCP registration code in `mcp_server/`.
- Confirm that Genie calls the registered tools and that the deployed MCP endpoint exposes them.
- Do not copy endpoint or tool-name lists from another Twiggy project or an online example; similarly named projects may have different contracts.
- If a route or tool needs changing, update the implementation and its tests together, not just this document.

## 8. Operational considerations

- Keep API keys, database credentials, signing secrets, and tokens in hosting environment variables.
- Commit `.env.example` with placeholder values only; never commit a real `.env`.
- Use database connection health checks and handle transient network errors.
- Do not blindly retry order-creation requests after timeouts. First check whether the order was created to avoid duplicate orders.
- Preserve evaluation output and document its limitations. An inconclusive check is not a verified pass.
