# Multi-Tenant E-Commerce Platform with AI Chatbot

Graduation Thesis Project - Ho Chi Minh City University of Technology (HCMUT)

## Overview

A multi-tenant e-commerce platform that enables multiple merchants to manage independent online stores within a shared infrastructure.

The system integrates an AI-powered customer support chatbot using Retrieval-Augmented Generation (RAG) and LoRA Fine-Tuning to provide personalized and knowledge-grounded responses.

---

## Features

### E-Commerce

- Multi-tenant architecture
- Merchant dashboard
- Product management
- Shopping cart & checkout
- Order management
- Customer management

### AI Chatbot

- Retrieval-Augmented Generation (RAG)
- Merchant-specific knowledge base
- Semantic search with vector database
- LoRA fine-tuned LLM
- Context-aware customer support

---

## Tech Stack

### Frontend

- React 18
- TypeScript

### Backend

- Node.js
- Express.js
- Prisma ORM
- PostgreSQL (Supabase)

### AI Service

- Python
- FastAPI
- LoRA / QLoRA
- Sentence Transformers
- Qdrant Vector Database

### DevOps

- Docker
- GitHub Actions

---

## Architecture

```text
React Frontend
       |
       v
Node.js Backend
       |
+------+------+
|             |
v             v
PostgreSQL   AI Service
(Supabase)   (FastAPI)
                  |
            +-----+-----+
            |           |
            v           v
         Qdrant      LLM + LoRA
```

---

## Team Members

| Student ID | Name |
|------------|------|
| 2252749 | Le Quang Thanh |
| 2252474 | Hoang Cong Minh |

---

## Supervisor

Faculty of Computer Science and Engineering

Ho Chi Minh City University of Technology (HCMUT)

---

## License

This project was developed for academic and research purposes as part of the Graduation Thesis program at HCMUT.