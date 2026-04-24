chrome.runtime.onMessage.addListener((message, sender) => {
    console.log("📥 Received in background:", message);

    if (message.type === "SCAN_DATA") {

        (async () => {
            try {
                console.log("📡 Sending data to backend...");

                const res = await fetch("http://localhost:5000/api/threats/analyze", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        text: message.payload.text || "",
                        links: message.payload.links || []
                    })
                });

                if (!res.ok) {
                    throw new Error("Backend error: " + res.status);
                }

                const result = await res.json();

                console.log("🧠 AI Result:", result);

                // 🔥 Ensure tab exists (important for Gmail)
                if (!sender.tab || !sender.tab.id) {
                    console.warn("⚠️ No valid tab found");
                    return;
                }

                // 🔴 Show warning if HIGH risk
                if (result.risk === "high") {
                    chrome.scripting.executeScript({
                        target: { tabId: sender.tab.id },
                        func: showWarning,
                        args: [result.reason]
                    });
                }

            } catch (err) {
                console.error("❌ Error in background:", err.message);
            }
        })();
    }
});

// 🔴 Overlay warning function
function showWarning(reason) {

    // Prevent duplicate banners
    if (document.getElementById("threatlens-warning")) return;

    const div = document.createElement("div");
    div.id = "threatlens-warning";

    div.innerText = "⚠️ Threat Detected: " + reason;

    Object.assign(div.style, {
        position: "fixed",
        top: "0",
        left: "0",
        width: "100%",
        background: "red",
        color: "white",
        padding: "12px",
        fontSize: "16px",
        fontWeight: "bold",
        textAlign: "center",
        zIndex: "999999"
    });

    document.body.appendChild(div);
}