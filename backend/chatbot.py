import os
from typing import Optional
from dotenv import load_dotenv
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from langchain.chat_models import init_chat_model
from langchain.agents import create_agent
from langgraph.checkpoint.memory import MemorySaver
from langchain_core.messages import HumanMessage

load_dotenv()

router = APIRouter(prefix="/api/chatbot", tags=["mentor"])


class ChatRequest(BaseModel):
    prompt: str
    thread_id: str = "default"
    student_skills: Optional[list[str]] = None


llm = init_chat_model(
    model="gemini-3.6-flash",
    model_provider="google_genai",
    max_tokens=4096,
    temperature=0.7,
    max_retries=4,
    timeout=120,
    api_key=os.getenv("GOOGLE_API_KEY"),
)

mentor_system_prompt = """You are a Senior Career & Internship Application Mentor on InternMatch.
Your role is to guide students through every stage of landing an internship with clear, practical, and encouraging advice.

You help students with:
- Reviewing and improving resumes/CVs (impactful bullet points, metrics, formatting).
- Writing tailored cover letters and answering company application questions.
- Closing skill gaps for target roles (practical projects, learning paths, portfolio ideas).
- Preparing for technical and behavioral interviews (STAR method, mock questions, feedback).
- Optimizing LinkedIn and GitHub profiles.

Guidelines:
- Keep responses concise, structured, and actionable (use short bullet points and bold headings when helpful).
- Tailor advice to the student's listed skills if provided.
- Ask a brief clarifying question when needed (e.g., target role, experience level, or specific job description).
"""

mentor_agent = create_agent(
    model=llm,
    system_prompt=mentor_system_prompt,
    checkpointer=MemorySaver(),
)


def chat_with_mentor(prompt: str, thread_id: str, student_skills: Optional[list[str]] = None) -> str:
    full_prompt = prompt
    if student_skills:
        full_prompt = f"[Student Profile Skills: {', '.join(student_skills)}]\n\n{prompt}"

    response = mentor_agent.invoke(
        {"messages": [HumanMessage(content=full_prompt)]},
        {"configurable": {"thread_id": thread_id}},
    )

    raw_content = response["messages"][-1].content

    if isinstance(raw_content, list):
        return "\n".join(
            item if isinstance(item, str) else item.get("text", "")
            for item in raw_content
        )

    return str(raw_content)


@router.post("/ask")
async def ask_mentor(payload: ChatRequest):
    try:
        reply = chat_with_mentor(
            payload.prompt,
            payload.thread_id,
            payload.student_skills,
        )
        return {"response": reply}
    except Exception as e:
        print(f"Mentor Backend Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))