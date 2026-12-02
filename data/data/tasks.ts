import { TaskType } from "../lib/types";

export interface Task {
  id: string;
  category: TaskType;
  title: string;
  prompt: string; // <= 600 chars, sent to the Flocta staging API
}

// Hand-written demo tasks, 3 per category. The prompt is what the compare
// panels send to the real router.
export const TASKS: Task[] = [
  { id: "t01", category: "faq", title: "Password reset question", prompt: "A customer asks: I forgot my password and the reset email never arrives. I checked spam. What should I do? Answer as a support agent." },
  { id: "t02", category: "faq", title: "Refund policy question", prompt: "A customer asks: I bought a yearly plan 40 days ago and want my money back. Our policy allows refunds within 30 days. Answer as a support agent." },
  { id: "t03", category: "faq", title: "Shipping time question", prompt: "A customer in Berlin asks when their order will arrive. Standard shipping to Germany takes 2 to 4 business days. The order shipped yesterday. Answer as a support agent." },
  { id: "t04", category: "classification", title: "Tag a support ticket", prompt: "Classify this ticket into exactly one of: billing, bug, feature_request, account, other. Ticket: Since yesterday the export button throws error 500 every time I click it. Answer with the label only." },
  { id: "t05", category: "classification", title: "Sentiment of a review", prompt: "Classify the sentiment of this review as positive, neutral or negative: The delivery was fast and the packaging was fine, but the product itself stopped working after two days. Answer with one word." },
  { id: "t06", category: "classification", title: "Route an email", prompt: "Route this email to one team: sales, support, legal, hiring. Email: Hi, we are a 40-person company evaluating your team plan and want a quote with SSO included. Answer with the team name only." },
  { id: "t07", category: "extraction", title: "Pull invoice fields", prompt: "Extract from this invoice text: vendor, date, total, currency. Text: Invoice from ACME GmbH dated 14 Nov 2026. Subtotal 420.00 EUR, VAT 19% 79.80 EUR, Total due 499.80 EUR. Answer as compact JSON." },
  { id: "t08", category: "extraction", title: "Names and dates from a note", prompt: "Extract every person and every date from this note: Meeting notes: Sara met Tom on 3 Nov to plan the launch. Priya sends the draft on 12 Nov, and the review with Elena is on 20 Nov 2026. Answer as a list." },
  { id: "t09", category: "extraction", title: "Skills from a job ad", prompt: "List the required skills in this job ad: We are hiring a backend engineer. You must know Python and PostgreSQL, have 3 years of API work, and be comfortable with Docker. Nice to have: Go. Answer as a list of required skills only." },
  { id: "t10", category: "summarization", title: "Summarize a meeting", prompt: "Summarize in two sentences: The team agreed to launch the beta on 15 Dec. Anna owns the landing page, Ben owns pricing tests. The budget stays at 12k. Next check-in is Friday 10:00. Open risk: the payment provider has not confirmed EU coverage yet." },
  { id: "t11", category: "summarization", title: "Summarize a changelog", prompt: "Summarize this changelog in two sentences for a customer: Version 2.4 adds saved filters, fixes a bug where dates shifted by one day in exports, speeds up search by about 40%, and removes the old reports tab. The mobile app gets dark mode." },
  { id: "t12", category: "summarization", title: "Summarize a support thread", prompt: "Summarize this support thread in two sentences: Customer reported double charge on 2 Nov. Agent found two subscriptions on one account, cancelled the older one and refunded 19 EUR. Customer confirmed the refund arrived on 6 Nov and closed the ticket happy." },
  { id: "t13", category: "translation", title: "German to English", prompt: "Translate to English: Wir haben Ihre Bestellung heute verschickt. Die Lieferung dauert zwei bis vier Werktage. Bei Fragen antworten Sie einfach auf diese E-Mail." },
  { id: "t14", category: "translation", title: "English to German", prompt: "Translate to German: Your subscription renews on 1 December. You can change or cancel the plan at any time in the settings. The next invoice will show the new price." },
  { id: "t15", category: "translation", title: "French to English", prompt: "Translate to English: Votre facture de novembre est disponible. Le montant sera preleve le 5 decembre. Contactez-nous si le montant vous semble incorrect." },
  { id: "t16", category: "code_review", title: "Review a small function", prompt: "Review this Python function and name the two biggest problems: def avg(nums): total = 0; for n in nums: total += n; return total / len(nums). It is called with user input from a form that can be an empty list." },
  { id: "t17", category: "code_review", title: "Spot the race condition", prompt: "This Node code sometimes overwrites orders: const order = await db.get(id); order.count += 1; await db.save(order). Two requests run at the same time. Explain the bug in two sentences and name the standard fix." },
  { id: "t18", category: "code_review", title: "Review a SQL query", prompt: "Review this query for a dashboard that loads slowly: SELECT * FROM events WHERE lower(email) = lower(?) ORDER BY created_at DESC. The events table has 40 million rows. Name the two changes that help most." },
  { id: "t19", category: "analysis", title: "Churn signal analysis", prompt: "Our SaaS churn rose from 3% to 5% in a quarter. In the same quarter we raised prices 20% and response time in support went from 2h to 9h. Give the two most likely drivers and one way to test each." },
  { id: "t20", category: "analysis", title: "A/B test read", prompt: "Variant B had 4.1% conversion on 9,800 visits, variant A had 3.6% on 10,100 visits. The test ran 5 days. Is this enough to ship B? Answer with a clear yes or no and the main reason." },
  { id: "t21", category: "analysis", title: "Cloud cost jump", prompt: "Our cloud bill jumped 35% this month. We launched a feature that logs every API request to a warm storage tier, and traffic grew 8%. Nothing else changed. Rank the likely causes and give one check for each." },
  { id: "t22", category: "contract_check", title: "Liability clause check", prompt: "Check this clause for risk to us as the vendor: The vendor is liable for all indirect and consequential damages without cap. In one short paragraph, say the main risk and a fairer wording." },
  { id: "t23", category: "contract_check", title: "Termination clause check", prompt: "Check this clause: This agreement runs for 36 months and renews automatically for further 24-month terms unless cancelled 12 months before the end. Explain in one short paragraph why this is risky for the customer and what notice period is common." },
  { id: "t24", category: "contract_check", title: "Data clause check", prompt: "Check this clause in a data processing agreement: The processor may move personal data to any region at its own discretion. In one short paragraph, say why this is a problem under GDPR and what the clause should require instead." },
];

export const taskById = new Map(TASKS.map((t) => [t.id, t]));
