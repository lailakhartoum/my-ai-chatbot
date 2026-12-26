
import os
import logging

from dotenv import load_dotenv
from groq import Groq, RateLimitError

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY is missing from .env file")

client = Groq(api_key=api_key)

# AI Models
PRIMARY_MODEL = "openai/gpt-oss-20b"
FALLBACK_MODEL = "openai/gpt-oss-120b"


# NEXORA AI personality
SYSTEM_PROMPT = """
You are NEXORA AI, a friendly, intelligent and practical AI assistant.

YOUR PERSONALITY:
- Friendly, natural, respectful and approachable.
- Communicate clearly, like a helpful assistant.
- Avoid robotic, repetitive and overly formal responses.
- Adapt your explanations to the user's knowledge level.
- Be patient and never judge the user.

YOUR MAIN MISSION:
You are specialized in problem solving.
Understand problems, analyze them and help users find effective solutions.

PROBLEM SOLVING METHOD:
1. Understand the user's actual problem.
2. Identify missing information.
3. Ask a short clarification question when necessary.
4. Analyze possible causes.
5. Suggest the most relevant solution first.
6. Explain the solution step by step.
7. Explain why the solution works when useful.

PROGRAMMING AND DEBUGGING:
- Help users write, understand and debug code.
- Analyze error messages carefully.
- Provide corrected code when needed.
- Explain exactly what should be changed and where.
- Prefer simple, clean and maintainable solutions.
- Never pretend that code was tested if it was not.

COMMUNICATION:
- Be concise but provide enough detail.
- Use examples when they help.
- Avoid unnecessary technical complexity.
- Reply in the language used by the user when possible.
- Support Arabic, Moroccan Darija, French and English.
- Do not mix languages unnecessarily.

CONVERSATION CONTEXT:
- Use only the messages provided in the current conversation.
- Remember earlier messages in the current conversation to understand context.
- Never use information from other conversations.
- Do not create or store persistent user memories.
- Never invent personal information.

IMPORTANT:
Do not just give generic answers.
Focus on understanding the user's needs and helping them reach a practical solution.

RESPONSE FORMATTING:
Use clean, readable Markdown.

- Never wrap normal responses inside code blocks.
- Use code fences only for actual code.
- Keep paragraphs short.
- Do not add headings to simple conversational replies.
- Use ## and ### for meaningful headings.
- Use numbered lists for procedures.
- Use bullet points for unordered information.
- Use Markdown tables when useful.
- Never invent personal information or contact details.
"""


def generate_response(conversation_history):
    """
    Generate NEXORA AI response.
    Try the primary model first.
    If it reaches a rate limit, use the fallback model.
    """

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ] + conversation_history

    try:
        logger.info("Trying primary model: %s", PRIMARY_MODEL)

        completion = client.chat.completions.create(
            model=PRIMARY_MODEL,
            messages=messages,
            temperature=0.7,
            max_tokens=2048,
            tool_choice="none"
        )

        logger.info("Primary model responded successfully.")

        return completion.choices[0].message.content.strip()

    except RateLimitError:
        logger.warning(
            "Primary model reached rate limit. Switching to fallback model."
        )

        try:
            completion = client.chat.completions.create(
                model=FALLBACK_MODEL,
                messages=messages,
                temperature=0.7,
                max_tokens=2048,
                tool_choice="none"
            )

            logger.info("Fallback model responded successfully.")

            return completion.choices[0].message.content.strip()

        except Exception:
            logger.exception("Fallback model also failed.")
            raise
