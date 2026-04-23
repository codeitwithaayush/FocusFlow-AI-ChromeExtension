// Listening for the 'organize' command from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "organizeTabs") {
    runAiOrganization(sendResponse);
    return true; // Keep channel open for async response
  }
});

async function runAiOrganization(sendResponse) {
  // Check for the AI object specifically in the service worker context
  if (typeof ai === 'undefined' || !ai.languageModel) {
    sendResponse({ status: "error", message: "AI API not found in Background. Ensure chrome://flags are set." });
    return;
  }

  try {
    const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
    const tabData = tabs.map(t => ({ id: t.id, title: t.title }));

    const session = await ai.languageModel.create({
      systemPrompt: "Group tabs into categories: Work, Social, News, Other. Return ONLY JSON: {'CategoryName': [id1, id2]}"
    });

    const response = await session.prompt(`Categorize: ${JSON.stringify(tabData)}`);
    const cleanJson = response.replace(/```json|```/g, "").trim();
    const groups = JSON.parse(cleanJson);

    for (const [category, tabIds] of Object.entries(groups)) {
      const group = await chrome.tabs.group({ tabIds: tabIds.map(Number) });
      await chrome.tabGroups.update(group, { title: category });
    }

    sendResponse({ status: "success" });
    session.destroy();
  } catch (e) {
    sendResponse({ status: "error", message: e.message });
  }
}