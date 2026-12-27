
const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");
const keypad = document.getElementById("keypad");

const themeToggle = document.getElementById("themeToggle");
const modeToggle = document.getElementById("modeToggle");
const scientificPanel = document.getElementById("scientificPanel");

const historyPanel = document.getElementById("historyPanel");
const historyList = document.getElementById("historyList");

let expression = "";
let justCalculated = false;
let history = [];
let scientificMode = false;

const operators = ["+", "−", "×", "÷", "^"];

function formatNumber(number) {
    if (!Number.isFinite(number)) {
        throw new Error("Math error");
    }

    return Number(number.toPrecision(12)).toString();
}

// Safe mathematical expression parser
function calculate(input) {
    let tokens = input.match(
        /(?:\d+\.?\d*|\.\d+)|sin|cos|tan|log|ln|sqrt|π|e|[+\-−×÷^()%!]/gi
    );

    if (!tokens || tokens.join("") !== input.replace(/\s/g, "")) {
        throw new Error("Invalid expression");
    }

    let index = 0;

    function peek() {
        return tokens[index];
    }

    function match(value) {
        if (peek() === value) {
            index++;
            return true;
        }
        return false;
    }

    function factorial(n) {
        if (!Number.isInteger(n) || n < 0 || n > 170) {
            throw new Error("Invalid factorial");
        }

        let answer = 1;
        for (let i = 2; i <= n; i++) answer *= i;
        return answer;
    }

    function primary() {
        if (match("(")) {
            const value = addition();
            if (!match(")")) throw new Error("Missing bracket");
            return value;
        }

        if (match("+")) return primary();
        if (match("-") || match("−")) return -primary();

        const token = peek();

        if (["sin", "cos", "tan", "log", "ln"].includes(token)) {
            index++;
            if (!match("(")) throw new Error("Missing bracket");

            const value = addition();

            if (!match(")")) throw new Error("Missing bracket");

            const radians = value * Math.PI / 180;

            switch (token) {
                case "sin": return Math.sin(radians);
                case "cos": return Math.cos(radians);
                case "tan":
                    if (Math.abs(Math.cos(radians)) < 1e-12)
                        throw new Error("Undefined");
                    return Math.tan(radians);
                case "log":
                    if (value <= 0) throw new Error("Invalid log");
                    return Math.log10(value);
                case "ln":
                    if (value <= 0) throw new Error("Invalid log");
                    return Math.log(value);
            }
        }

        if (match("π")) return Math.PI;
        if (match("e")) return Math.E;

        const number = Number(token);

        if (!Number.isFinite(number)) throw new Error("Invalid number");

        index++;
        return number;
    }

    function postfix() {
        let value = primary();

        while (match("!")) {
            value = factorial(value);
        }

        return value;
    }

    function power() {
        let value = postfix();

        if (match("^")) {
            value = Math.pow(value, unary());
        }

        return value;
    }

    function unary() {
        return power();
    }

    function multiplication() {
        let value = unary();

        while (["×", "÷", "*", "/"].includes(peek())) {
            const op = tokens[index++];

            if (op === "×" || op === "*") {
                value *= unary();
            } else {
                const divisor = unary();

                if (divisor === 0) throw new Error("Cannot divide by zero");

                value /= divisor;
            }
        }

        return value;
    }

    function addition() {
        let value = multiplication();

        while (["+", "−", "-"].includes(peek())) {
            const op = tokens[index++];

            if (op === "+") {
                value += multiplication();
            } else {
                value -= multiplication();
            }
        }

        return value;
    }

    const answer = addition();

    if (index !== tokens.length || !Number.isFinite(answer)) {
        throw new Error("Invalid expression");
    }

    return answer;
}

function updateDisplay() {
    expressionDisplay.textContent = expression || "0";

    if (!expression) {
        resultDisplay.textContent = "0";
        return;
    }

    try {
        let preview = expression;

        // Only preview complete expressions
        if (/[+\-−×÷^.]$/.test(preview)) {
            resultDisplay.textContent = "";
            return;
        }

        resultDisplay.textContent = formatNumber(calculate(preview));
    } catch {
        resultDisplay.textContent = "";
    }
}

function addValue(value) {
    if (justCalculated && !operators.includes(value)) {
        expression = "";
    }

    justCalculated = false;

    const last = expression.slice(-1);

    if (operators.includes(value)) {
        if (!expression && value !== "−") return;

        if (operators.includes(last)) {
            expression = expression.slice(0, -1);
        }
    }

    if (value === ".") {
        const current = expression.split(/[+\-−×÷^()%]/).pop();

        if (current.includes(".")) return;
    }

    expression += value;
    updateDisplay();
}

function clearAll() {
    expression = "";
    justCalculated = false;
    updateDisplay();
}

function deleteLast() {
    if (justCalculated) {
        clearAll();
        return;
    }

    expression = expression.slice(0, -1);
    updateDisplay();
}

function saveHistory(exp, answer) {
    history.unshift({
        expression: exp,
        result: answer
    });

    history = history.slice(0, 30);

    renderHistory();
}

function renderHistory() {
    if (!history.length) {
        historyList.innerHTML = `
            <div class="empty-history">
                <span>◷</span>
                <p>No calculations yet</p>
            </div>`;
        return;
    }

    historyList.replaceChildren();

    history.forEach(item => {
        const row = document.createElement("div");
        row.className = "history-item";

        const exp = document.createElement("div");
        exp.className = "history-expression";
        exp.textContent = item.expression;

        const result = document.createElement("div");
        result.className = "history-result";
        result.textContent = "= " + item.result;

        row.append(exp, result);

        row.addEventListener("click", () => {
            expression = item.result;
            justCalculated = true;
            updateDisplay();
        });

        historyList.appendChild(row);
    });
}

function calculateResult() {
    if (!expression) return;

    try {
        const answer = formatNumber(calculate(expression));

        saveHistory(expression, answer);

        expression = answer;
        justCalculated = true;

        expressionDisplay.textContent = answer;
        resultDisplay.textContent = "= " + answer;
    } catch (error) {
        resultDisplay.textContent = error.message;
    }
}

function specialAction(action) {
    if (!expression) return;

    try {
        const value = calculate(expression);

        switch (action) {
            case "sqrt":
                if (value < 0) throw new Error("Invalid square root");
                expression = formatNumber(Math.sqrt(value));
                break;

            case "square":
                expression = formatNumber(value * value);
                break;

            case "reciprocal":
                if (value === 0) throw new Error("Cannot divide by zero");
                expression = formatNumber(1 / value);
                break;

            case "sign":
                expression = formatNumber(-value);
                break;
        }

        justCalculated = true;
        updateDisplay();

    } catch (error) {
        resultDisplay.textContent = error.message;
    }
}

keypad.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;

    if (button.dataset.action) {
        switch (button.dataset.action) {
            case "clear": clearAll(); break;
            case "delete": deleteLast(); break;
            case "calculate": calculateResult(); break;
            default: specialAction(button.dataset.action);
        }
    } else if (button.dataset.value) {
        addValue(button.dataset.value);
    }
});

scientificPanel.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button?.dataset.value) {
        addValue(button.dataset.value);
    }
});

themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    themeToggle.textContent = isDark ? "☀" : "☾";

    localStorage.setItem("calcora-theme", isDark ? "dark" : "light");
});

if (localStorage.getItem("calcora-theme") === "dark") {
    document.body.classList.add("dark");
    themeToggle.textContent = "☀";
}

modeToggle.addEventListener("click", () => {
    scientificMode = !scientificMode;

    scientificPanel.hidden = !scientificMode;

    modeToggle.textContent = scientificMode ? "STANDARD" : "SCIENTIFIC";

    document.getElementById("modeLabel").textContent =
        scientificMode ? "SCIENTIFIC" : "STANDARD";
});

document.getElementById("historyToggle").addEventListener("click", () => {
    historyPanel.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
});

document.getElementById("clearHistory").addEventListener("click", () => {
    history = [];
    renderHistory();
});

// Keyboard support
document.addEventListener("keydown", event => {
    const key = event.key;

    if (/^[0-9.]$/.test(key)) {
        addValue(key);
    } else if (key === "+") {
        addValue("+");
    } else if (key === "-") {
        addValue("−");
    } else if (key === "*") {
        addValue("×");
    } else if (key === "/") {
        event.preventDefault();
        addValue("÷");
    } else if (key === "(" || key === ")") {
        addValue(key);
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculateResult();
    } else if (key === "Backspace") {
        deleteLast();
    } else if (key === "Escape") {
        clearAll();
    } else if (key === "%") {
        addValue("%");
    }
});

updateDisplay();
renderHistory();
