# Email Triage OpenEnv

A real-world environment for AI agents to learn email triage, scheduling, and conflict resolution.

## Environment Description
This environment simulates a professional workspace where an agent must manage an inbox and a calendar. The agent receives tickets (emails) and must perform actions like categorization, prioritization, and scheduling based on instructions and existing calendar constraints.

## Action Space
The agent can perform the following actions:
- `categorize`: Assign a category (Technical, Billing, General) to a ticket.
- `prioritize`: Assign a priority (low, medium, high) to a ticket.
- `schedule`: Create a calendar event from a ticket request, checking for conflicts.
- `submit`: Finalize the task.

## Observation Space
The agent observes:
- `tickets`: A list of incoming emails with subjects and bodies.
- `calendar`: A list of existing meetings.
- `instructions`: Specific goals for the current task.

## Tasks
1. **Easy: Ticket Categorization** - Correctly label a technical support request.
2. **Medium: Batch Prioritization** - Handle multiple tickets and identify urgent issues.
3. **Hard: Conflict Resolution** - Schedule a meeting by resolving a conflict with an existing calendar event.

## Setup & Usage
1. Install dependencies: `npm install`
2. Start the environment: `npm run dev`
3. Access the dashboard at `http://localhost:3000`

## OpenEnv API
- `POST /reset`: Reset the environment.
- `POST /step`: Perform an action.
- `GET /state`: Get full environment state.
- `GET /tasks`: List available tasks.
- `GET /grader`: Get current task score.
- `GET /baseline`: Get baseline performance scores.

## Deployment Instructions

### 1. GitHub Repository
1. Create a new repository on GitHub.
2. Initialize git in your local project:
   ```bash
   git init
   git add .
   git commit -m "Initial OpenEnv commit"
   ```
3. Push to GitHub:
   ```bash
   git remote add origin <your-repo-url>
   git branch -M main
   git push -u origin main
   ```

### 2. Hugging Face Spaces
1. Create a new Space on Hugging Face.
2. Select **Docker** as the SDK.
3. Choose the **Blank** template or connect your GitHub repository.
4. If connecting via GitHub:
   - Go to **Settings** > **Connected Repository**.
   - Select your GitHub repo.
5. If uploading directly:
   - Clone the Space repo.
   - Copy all files from this project into the Space repo.
   - Push to Hugging Face:
     ```bash
     git add .
     git commit -m "Deploy to HF Spaces"
     git push
     ```
6. Ensure the Space is tagged with `openenv` in the metadata (usually in `README.md` frontmatter).

### 3. OpenEnv Metadata (README.md Frontmatter)
Add this to the top of your `README.md` on Hugging Face:
```yaml
---
title: Email Triage OpenEnv
emoji: 📧
colorFrom: orange
colorTo: black
sdk: docker
app_port: 3000
tags:
  - openenv
---
```
