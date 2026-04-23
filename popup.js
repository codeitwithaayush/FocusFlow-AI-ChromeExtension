document.getElementById('organizeBtn').addEventListener('click', async () => {
  const status = document.getElementById('status');
  status.innerText = "Analyzing tabs with Gemini Nano...";

  // 1. Get all open tabs (excluding internal chrome pages)
  const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
  const tabData = tabs.map(t => ({ id: t.id, title: t.title }));

  // 2. Initialize Built-in AI
  const session = await ai.languageModel.create({
    systemPrompt: "You are a tab management assistant. Group the following tabs into 3-5 logical categories like 'Work', 'Research', 'Social', or 'Shopping'. Return ONLY a JSON object where keys are category names and values are arrays of tab IDs."
  });

  // 3. Prompt the AI
  const prompt = `Categorize these tabs: ${JSON.stringify(tabData)}`;
  const response = await session.prompt(prompt);
  
  try {
    const groups = JSON.parse(response.trim());
    
    // 4. Execute Tab Grouping in Chrome
    for (const [category, tabIds] of Object.entries(groups)) {
      const group = await chrome.tabs.group({ tabIds });
      await chrome.tabGroups.update(group, { title: category, color: "blue" });
    }
    status.innerText = "Done! Workspace organized.";
  } catch (e) {
    status.innerText = "AI returned invalid JSON. Try again.";
    console.error(response);
  }
});