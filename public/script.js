// Counter to assign unique IDs to bot messages
let messageCount = 0;
let selectedFile = null;
let typingInterval = null; // Track the interval for stopping

// Utility function to scroll the chat container to the bottom
function scrollToBottom() {
    const chatContainer = document.getElementById("chatContainer");
    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// Function to append a message to the chat container
function appendMessage(sender, message, id = null, isImage = false, imageUrl = null) {
    let messageHtml = "";
    if (isImage && imageUrl) {
        messageHtml = `
          <div class="message ${sender}">
            <div class="msg-header">${capitalizeFirstLetter(sender)}</div>
            <div class="msg-body" ${id ? `id="${id}"` : ""}>
                <img src="${imageUrl}" alt="Uploaded Image" style="max-width:200px; max-height:200px; border-radius:10px; margin-bottom:5px; display:block;">
                ${message ? `<div>${message}</div>` : ""}
            </div>
          </div>
        `;
    } else {
        messageHtml = `
          <div class="message ${sender}">
            <div class="msg-header">${capitalizeFirstLetter(sender)}</div>
            <div class="msg-body" ${id ? `id="${id}"` : ""}>${message}</div>
          </div>
        `;
    }
    document.getElementById("chatContainer").insertAdjacentHTML('beforeend', messageHtml);
    scrollToBottom();
}

// Utility function to capitalize the first letter of a string
function capitalizeFirstLetter(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

// Function to handle sending a user message
function sendMessage() {
    const inputField = document.getElementById("text");
    const rawText = inputField.value;

    if (!rawText && !selectedFile) return; // Do nothing if input and file are empty

    // If an image is selected, show the image preview in chat
    if (selectedFile && selectedFile.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = function(e) {
            appendMessage("user", rawText, null, true, e.target.result);
            actuallySendMessage(rawText);
        };
        reader.readAsDataURL(selectedFile);
        inputField.value = ""; // Clear the input field
        return;
    }

    // Otherwise, just show the text
    appendMessage("user", rawText);
    inputField.value = ""; // Clear the input field
    actuallySendMessage(rawText);
}

function actuallySendMessage(rawText) {
    const formData = new FormData();
    formData.append("msg", rawText);
    if (selectedFile) {
        formData.append("file", selectedFile);
    }

    fetchBotResponse(formData); // Fetch response from the server
    selectedFile = null; // Reset the selected file after sending
}

// Function to fetch the bot's response from the server
function fetchBotResponse(formData) {
    fetch("/get", {
        method: "POST",
        body: formData,
    })
        .then((response) => response.text())
        .then((data) => displayBotResponse(data))
        .catch(() => displayError())
        .finally(() => {
            selectedFile = null; // Reset the selected file after sending
        });
}

// Function to display the bot's response with a gradual reveal effect
function displayBotResponse(data) {
    const botMessageId = `botMessage-${messageCount++}`; // Increment messageCount properly
    appendMessage("GenieBot", "", botMessageId); // Add placeholder for bot message

    const botMessageDiv = document.getElementById(botMessageId);
    botMessageDiv.textContent = ""; // Ensure it's empty

    let index = 0;
    const stopButton = document.getElementById("stop");
    stopButton.style.display = "inline-block";

    typingInterval = setInterval(() => {
        if (index < data.length) {
            botMessageDiv.textContent += data[index++]; // Gradually add characters
        } else {
            clearInterval(typingInterval);
            stopButton.style.display = "none";
        }
    }, 30);

    stopButton.onclick = function() {
        clearInterval(typingInterval);
        stopButton.style.display = "none";
    };
}

// Function to display an error message in the chat
function displayError() {
    appendMessage("model error", "Failed to fetch a response from the server.");
    const stopButton = document.getElementById("stop");
    stopButton.style.display = "none";
}

// Attach event listeners for the send button and the Enter key
function attachEventListeners() {
    const sendButton = document.getElementById("send");
    const inputField = document.getElementById("text");
    const attachmentButton = document.getElementById("attachment");
    const fileInput = document.getElementById("fileInput");

    sendButton.addEventListener("click", sendMessage);

    inputField.addEventListener("keypress", (event) => {
        if (event.key === "Enter") {
            sendMessage();
        }
    });

    // Trigger file input on attachment button click
    attachmentButton.addEventListener("click", () => {
        fileInput.click();
    });

    // Store selected file and show preview
    fileInput.addEventListener("change", (event) => {
        selectedFile = event.target.files[0];
        // Do not append message here; wait for sendMessage to handle preview
    });
}

// Initialize the chat application when the DOM is fully loaded
document.addEventListener("DOMContentLoaded", attachEventListeners);
