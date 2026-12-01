// ==================================
// STUDY MATE AI - JAVASCRIPT
// ==================================

// PAGE NAVIGATION & ACTIVE SIDEBAR HIGHLIGHT

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");

    document.querySelectorAll(".sidebar nav button").forEach(btn => {
        btn.classList.remove("active-nav");
    });

    const activeBtn = document.getElementById("nav-" + pageId);
    if (activeBtn) {
        activeBtn.classList.add("active-nav");
    }
}


// FORMAT AI RESPONSE (CLEAN HEADINGS, BOLD & BULLETS)

function formatAIResponse(text) {
    let safe = escapeHTML(text);

    safe = safe.replace(/^###\s+(.*)$/gm, '<strong style="font-size: 1.08em; display: block; margin-top: 12px; color: #3730a3;">$1</strong>');
    safe = safe.replace(/^##\s+(.*)$/gm, '<strong style="font-size: 1.15em; display: block; margin-top: 14px; color: #3730a3;">$1</strong>');
    safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/^\s*[\*\-]\s+(.*)$/gm, '&bull; $1');
    safe = safe.replace(/\n/g, '<br>');

    return safe;
}


// AI API CONNECTION

async function askAI(endpoint, data) {
    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "AI request failed");
        }

        return result;

    } catch (error) {
        console.error("AI Error:", error);
        throw error;
    }
}


// AI CHAT ASSISTANT

async function sendMessage() {
    const input = document.getElementById("chatInput");
    const chatBox = document.getElementById("chatBox");

    const message = input.value.trim();

    if (!message) {
        alert("Please enter your question!");
        return;
    }

    chatBox.innerHTML += `
        <div class="user-message">${escapeHTML(message)}</div>
    `;

    input.value = "";

    const loading = document.createElement("div");
    loading.className = "bot-message";
    loading.textContent = "Study Mate AI is thinking...";
    chatBox.appendChild(loading);

    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const result = await askAI("/api/chat", {
            message: message
        });

        const replyText = result.reply || result.response || "No answer received.";
        loading.innerHTML = formatAIResponse(replyText);

    } catch (error) {
        loading.textContent = "Unable to connect to AI. Please check your server and API settings.";
    }

    chatBox.scrollTop = chatBox.scrollHeight;
}


// ENTER KEY FOR CHAT

document.getElementById("chatInput").addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        sendMessage();
    }
});


// INTERACTIVE AI QUIZ GENERATOR

let currentQuizData = [];
let userAnswers = {};

async function generateQuiz() {
    const topic = document.getElementById("quizTopic").value.trim();
    const output = document.getElementById("quizResult");

    if (!topic) {
        alert("Please enter a quiz topic!");
        return;
    }

    output.innerHTML = "<p style='color: #64748b; font-weight: 500;'>Generating your interactive quiz...</p>";
    userAnswers = {};

    try {
        const result = await askAI("/api/quiz", { topic: topic });
        currentQuizData = result.questions || [];

        if (!currentQuizData.length) {
            output.textContent = "Could not create quiz questions. Try another topic.";
            return;
        }

        renderQuiz(output);

    } catch (error) {
        output.textContent = "Unable to generate quiz. Please try again.";
    }
}

function renderQuiz(container) {
    let html = `<div id="quizScoreBanner" style="margin-bottom: 16px; padding: 12px 16px; background: #eef2ff; border-radius: 10px; font-weight: 700; font-size: 1.05em; color: #3730a3;">Select an option below to check your answer</div>`;

    currentQuizData.forEach((q, qIndex) => {
        html += `
            <div class="quiz-card" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 14px; padding: 18px; margin-bottom: 16px;">
                <p style="font-weight: 600; margin-bottom: 12px; color: #0f172a; font-size: 1rem;">${qIndex + 1}. ${escapeHTML(q.question)}</p>
                <div style="display: flex; flex-direction: column; gap: 9px;">
        `;

        q.options.forEach((opt, optIndex) => {
            html += `
                <button 
                    id="q${qIndex}_opt${optIndex}"
                    onclick="selectOption(${qIndex}, ${optIndex})"
                    style="text-align: left; padding: 11px 15px; border: 1.5px solid #cbd5e1; border-radius: 10px; background: #ffffff; color: #0f172a; cursor: pointer; font-size: 0.95em; font-weight: 500; box-shadow: none;">
                    ${String.fromCharCode(65 + optIndex)}. ${escapeHTML(opt)}
                </button>
            `;
        });

        html += `
                </div>
                <p id="q${qIndex}_feedback" style="margin-top: 10px; font-size: 0.92em; font-weight: 600;"></p>
            </div>
        `;
    });

    container.innerHTML = html;
}

function selectOption(qIndex, selectedIndex) {
    if (userAnswers[qIndex] !== undefined) return;

    userAnswers[qIndex] = selectedIndex;
    const correctIndex = currentQuizData[qIndex].answer;

    currentQuizData[qIndex].options.forEach((_, idx) => {
        const btn = document.getElementById(`q${qIndex}_opt${idx}`);
        btn.style.cursor = "default";

        if (idx === correctIndex) {
            btn.style.background = "#dcfce7";
            btn.style.borderColor = "#16a34a";
            btn.style.color = "#14532d";
            btn.style.fontWeight = "700";
        } else if (idx === selectedIndex) {
            btn.style.background = "#fee2e2";
            btn.style.borderColor = "#dc2626";
            btn.style.color = "#7f1d1d";
            btn.style.fontWeight = "600";
        } else {
            btn.style.color = "#64748b";
        }
    });

    const feedback = document.getElementById(`q${qIndex}_feedback`);
    if (selectedIndex === correctIndex) {
        feedback.textContent = "✅ Correct!";
        feedback.style.color = "#16a34a";
    } else {
        feedback.textContent = `❌ Wrong! Correct answer: ${String.fromCharCode(65 + correctIndex)}`;
        feedback.style.color = "#dc2626";
    }

    let score = 0;
    Object.keys(userAnswers).forEach(idx => {
        if (userAnswers[idx] === currentQuizData[idx].answer) score++;
    });

    const answeredCount = Object.keys(userAnswers).length;
    const banner = document.getElementById("quizScoreBanner");
    banner.textContent = `🏆 Score: ${score} / ${currentQuizData.length} (${answeredCount} of ${currentQuizData.length} answered)`;
}


// STUDY TIMER

let timerSeconds = 25 * 60;
let timerInterval = null;

function updateTimerDisplay() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;

    document.getElementById("timerDisplay").textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function startTimer() {
    if (timerInterval !== null) return;

    timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
            timerSeconds--;
            updateTimerDisplay();
        } else {
            clearInterval(timerInterval);
            timerInterval = null;
            alert("Great job! Your study session is complete 🎉");
        }
    }, 1000);
}

function pauseTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
}

function resetTimer() {
    pauseTimer();
    timerSeconds = 25 * 60;
    updateTimerDisplay();
}

updateTimerDisplay();


// AI NOTES GENERATOR & DOWNLOAD (TXT / PDF)

let lastRawNotes = "";
let lastNotesTopic = "";

async function generateNotes() {
    const topic = document.getElementById("notesTopic").value.trim();
    const output = document.getElementById("notesResult");
    const actions = document.getElementById("noteActions");

    if (!topic) {
        alert("Please enter a topic!");
        return;
    }

    actions.style.display = "none";
    output.innerHTML = "<p style='color: #64748b; font-weight: 500;'>Creating your study notes...</p>";

    try {
        const result = await askAI("/api/notes", {
            topic: topic
        });

        const notesText = result.notes || result.response || "No notes received.";
        lastRawNotes = notesText;
        lastNotesTopic = topic;

        output.innerHTML = formatAIResponse(notesText);
        actions.style.display = "flex";

    } catch (error) {
        output.textContent = "Unable to generate notes. Please try again.";
    }
}

function downloadNotesTXT() {
    if (!lastRawNotes) return;

    const cleanText = `STUDY MATE AI - STUDY NOTES\nTopic: ${lastNotesTopic}\n${"=".repeat(40)}\n\n` +
        lastRawNotes.replace(/\*\*/g, "").replace(/###\s*/g, "").replace(/##\s*/g, "");

    const blob = new Blob([cleanText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${lastNotesTopic.replace(/\s+/g, "_")}_Notes.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function downloadNotesPDF() {
    const outputHTML = document.getElementById("notesResult").innerHTML;
    if (!outputHTML) return;

    const printWindow = window.open("", "_blank", "width=800,height=600");
    printWindow.document.write(`
        <html>
        <head>
            <title>${escapeHTML(lastNotesTopic)} - Study Notes</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 30px; line-height: 1.6; color: #1e293b; }
                h1 { color: #3730a3; border-bottom: 2px solid #4f46e5; padding-bottom: 8px; }
                .footer { margin-top: 30px; font-size: 12px; color: #64748b; text-align: center; }
            </style>
        </head>
        <body>
            <h1>📚 ${escapeHTML(lastNotesTopic)} - Study Notes</h1>
            <div>${outputHTML}</div>
            <div class="footer">Generated by Study Mate AI</div>
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
        printWindow.print();
    }, 300);
}


// AI TEXT SUMMARIZER

async function summarizeText() {
    const content = document.getElementById("summaryText").value.trim();
    const output = document.getElementById("summaryResult");

    if (!content) {
        alert("Please paste your study content!");
        return;
    }

    output.innerHTML = "<p style='color: #64748b; font-weight: 500;'>Summarizing your content...</p>";

    try {
        const result = await askAI("/api/summarize", {
            text: content
        });

        const summaryText = result.summary || result.response || "No summary received.";
        output.innerHTML = formatAIResponse(summaryText);

    } catch (error) {
        output.textContent = "Unable to summarize. Please try again.";
    }
}


// SAFE HTML DISPLAY

function escapeHTML(text) {
    return String(text).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}