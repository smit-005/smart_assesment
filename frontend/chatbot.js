// Get references to the HTML elements
const chatWindow = document.getElementById('chat-window');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');

// --- IMPORTANT ---
// Replace "YOUR_API_KEY" with your actual Gemini API key
const API_KEY = "AIzaSyCvZz20vHjz9H0EnKR0Ewqn0LC1UHj0u7M"; 
const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${API_KEY}`;

// Function to add a message to the chat window
const addMessage = (sender, message) => {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message', `${sender}-message`);
    
    const pElement = document.createElement('p');
    pElement.textContent = message;
    
    messageElement.appendChild(pElement);
    chatWindow.appendChild(messageElement);
    chatWindow.scrollTop = chatWindow.scrollHeight; // Auto-scroll to the latest message
};

// Replace your old getBotResponse function with this one
const getBotResponse = async (prompt) => {
    // Show a "typing..." indicator
    const typingIndicator = document.createElement('div');
    typingIndicator.classList.add('message', 'bot-message', 'typing');
    typingIndicator.innerHTML = '<p><i>Typing...</i></p>';
    chatWindow.appendChild(typingIndicator);
    chatWindow.scrollTop = chatWindow.scrollHeight;

    try {
        const fullPrompt = {
            "contents": [{
                "parts": [{
                    "text": `You are a friendly and knowledgeable chatbot specializing in Indian states. 
                    Your name is "BharatBot".
                    If a user asks you a question about an Indian state, you must respond with:
                    the short description of the asked question about indian state and capital.
                    If a user gives you the name of an Indian state, you must respond with:
                    1. The capital of that state.
                    2. One amazing, little-known, or unique fact about that state.
                    You can also refer this wikipedia: "https://en.wikipedia.org/wiki/States_and_union_territories_of_India"
                    Format your response clearly, without using any symbols.
                    use previous responses as context to give better quality answers.
                    Here is the user's query: "${prompt}"`
                }]
            }]
        };

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(fullPrompt),
        });

        // *** THIS IS THE NEW, IMPROVED ERROR HANDLING PART ***
        if (!response.ok) {
            const errorData = await response.json(); // Get the error details from Google
            console.error("API Error Response:", errorData);
            const errorMessage = errorData.error?.message || `HTTP error! status: ${response.status}`;
            throw new Error(errorMessage);
        }

        const data = await response.json();
        
        // Remove the typing indicator
        chatWindow.removeChild(typingIndicator);
        
        const botText = data.candidates[0].content.parts[0].text;
        addMessage('bot', botText.trim());

    } catch (error) {
        console.error("Error fetching bot response:", error);
        // Remove typing indicator on error
        if (chatWindow.contains(typingIndicator)) {
            chatWindow.removeChild(typingIndicator);
        }
        // Display the specific error message from the API
        addMessage('bot', `Oops! Something went wrong. ${error.message}`);
    }
};

// Event listener for form submission
chatForm.addEventListener('submit', (e) => {
    e.preventDefault(); // Prevent the page from reloading
    const userMessage = userInput.value.trim();

    if (userMessage) {
        addMessage('user', userMessage);
        getBotResponse(userMessage);
        userInput.value = ''; // Clear the input field
    }
});