# 0G Compute Network Inference Documentation

The 0G Compute Network is a decentralized AI inference infrastructure designed for verifiable computation.

### 1. Architecture Overview
The 0G Compute Network is a decentralized AI inference infrastructure designed for verifiable computation.
*   **Verifiable AI (TeeML):** All services utilize Trusted Execution Environments (TEE) to ensure that model execution is tamper-proof and verifiable.
*   **Decentralized Provider Network:** Independent providers host models (LLMs, Stable Diffusion, Whisper) and are discovered via a registry.
*   **Economic Layer:** Built on the 0G Chain, using 0G tokens for payments via a ledger and sub-account system.
*   **OpenAI Compatibility:** The network exposes endpoints that are compatible with standard OpenAI SDKs and tools, acting as a transparent proxy.

### 2. Inference Workflow
To use the network, developers follow this lifecycle:
1.  **Funding:** Deposit 0G tokens into a global **Ledger** and then transfer a minimum of **1 0G** to a specific **Provider Sub-account**.
2.  **Discovery:** Query the network (via SDK or CLI) to list available providers, their models, and pricing.
3.  **Verification (Optional):** Verify the provider's TEE attestation report and Docker image integrity (via `sigstore` and `dstack-verifier`).
4.  **Authentication:** Generate a session secret or request headers using the Serving Broker.
5.  **Execution:** Send inference requests to the provider's endpoint.
6.  **Validation:** (Optional but recommended) Use the `ZG-Res-Key` from the response headers to verify the TEE signature of the output.

### 3. API/SDK Usage
The primary tool is the `@0glabs/0g-serving-broker` package.

**Installation:**
```bash
pnpm add @0glabs/0g-serving-broker
```

**Initialization (Node.js):**
```typescript
import { createZGComputeNetworkBroker } from "@0glabs/0g-serving-broker";
const broker = await createZGComputeNetworkBroker(wallet);
```

**Funding & Request Example:**
```typescript
// 1. Fund the provider (Required for first-time use)
await broker.ledger.transferFund(providerAddress, 'inference', BigInt(1 * 10**18));

// 2. Get Auth Headers
const headers = await broker.inference.getRequestHeaders(providerAddress);

// 3. Standard OpenAI-compatible Fetch
const response = await fetch(`${endpoint}/chat/completions`, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify({ messages, model })
});
```

**CLI Quickstart:**
*   `0g-compute-cli login`: Authenticate with a private key.
*   `0g-compute-cli inference list-providers`: Discover services.
*   `0g-compute-cli inference serve --provider <ADDR>`: Starts a local OpenAI-compatible proxy server at `localhost:3000`.

### 4. Key Concepts for 0G Inference
*   **Provider Sub-accounts:** You do not pay per request directly from your wallet. You "lock" funds into a provider's sub-account, which they draw from as they serve your requests.
*   **Acknowledgement:** A provider must be "acknowledged" (linking your account to their TEE signer) before use. The SDK handles this automatically during the first `transferFund` call.
*   **ZG-Res-Key:** A unique header returned in inference responses. It is the identifier used to cryptographically verify that the response was generated inside the claimed TEE.
*   **Auto-funding vs. Manual:** 
    *   **Node.js:** The SDK can automatically top up provider sub-accounts from your main ledger in the background.
    *   **Browser:** Requires manual transfers to avoid unexpected wallet (MetaMask) popups during active sessions.
*   **Service Types:** Currently supports `chatbot` (text), `text-to-image` (images), and `speech-to-text` (audio).
