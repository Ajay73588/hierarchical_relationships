const payloadInput = document.getElementById("payload");
const responseBox = document.getElementById("response");
const statusText = document.getElementById("status");
const submitButton = document.getElementById("submitBtn");
const copyButton = document.getElementById("copyBtn");
const apiBaseUrlInput = document.getElementById("apiBaseUrl");

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);
}

async function submitRequest() {
  const baseUrl = apiBaseUrlInput.value.trim().replace(/\/+$/, "");
  let payload;

  try {
    payload = JSON.parse(payloadInput.value);
  } catch (error) {
    setStatus("Payload is not valid JSON.", true);
    return;
  }

  submitButton.disabled = true;
  setStatus("Sending request...");
  responseBox.textContent = "Loading...";

  try {
    const response = await fetch(`${baseUrl}/bfhl`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const rawText = await response.text();
    let parsedBody;

    try {
      parsedBody = JSON.parse(rawText);
    } catch {
      parsedBody = rawText;
    }

    if (!response.ok) {
      responseBox.textContent =
        typeof parsedBody === "string"
          ? parsedBody
          : JSON.stringify(parsedBody, null, 2);
      setStatus(`Request failed with status ${response.status}.`, true);
      return;
    }

    responseBox.textContent = JSON.stringify(parsedBody, null, 2);
    setStatus("Request completed successfully.");
  } catch (error) {
    responseBox.textContent = String(error);
    setStatus("API request failed. Check the backend URL and server status.", true);
  } finally {
    submitButton.disabled = false;
  }
}

async function copyResponse() {
  try {
    await navigator.clipboard.writeText(responseBox.textContent);
    setStatus("Response copied to clipboard.");
  } catch (error) {
    setStatus("Copy failed in this browser.", true);
  }
}

submitButton.addEventListener("click", submitRequest);
copyButton.addEventListener("click", copyResponse);
