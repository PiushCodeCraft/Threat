console.log("✅ ThreatLens content script running");

// 🔥 ADD THIS (throttling control)
let lastScanTime = 0;

function extractData() {
    const links = [...document.querySelectorAll("a")]
        .map(a => a.href)
        .filter(Boolean);

    const text = document.body.innerText.slice(0, 4000);
    return { text, links };
}

// 🔹 Normal page scan (unchanged)
window.addEventListener("load", () => {
    const data = extractData();

    console.log("📤 Sending data:", data);

    chrome.runtime.sendMessage({
        type: "SCAN_DATA",
        payload: data
    });
});


// 🔥 Gmail Dynamic Content Fix (NON-DESTRUCTIVE + THROTTLED)

if (window.location.hostname.includes("mail.google.com")) {
    console.log("📧 Gmail detected, enabling dynamic scan...");

    const observer = new MutationObserver(() => {

        const now = Date.now();

        // ⛔ LIMIT: only once every 5 seconds
        if (now - lastScanTime < 5000) return;

        lastScanTime = now;

        const emailBody = document.querySelector(".a3s");

        if (emailBody) {
            const text = emailBody.innerText.slice(0, 4000);

            const links = Array.from(document.querySelectorAll("a"))
                .map(a => a.href);

            console.log("📡 Rescanning Gmail content...");

            chrome.runtime.sendMessage({
                type: "SCAN_DATA",
                payload: { text, links }
            });
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });
}