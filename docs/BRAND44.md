# Brand Studio in Compute Frontier Advanced 4.4

Open **Company directory → Headquarters → Brand studio**. If you renamed Headquarters, it is still the first directory group.

## Publish a first design

1. Under **Identity**, enter a company name, a one to six character symbol and a slogan. The symbol uses A–Z and digits. The slogan can differ from the founding mission.
2. Choose one of six **Logo** designs, or import an image. In **Style**, choose a preset or tap any color to customize it. Check how your colors look with **Merch**. Uniforms and boxes are visual mockups with no inventory cost.
3. **Divisions** lets you rename all nine directory groups while preserving their functions.
4. In **Website**, tap **Site offline** to switch the site on. Edit the page layout, headline, description and button. Test the button in the visitor preview.
5. Open **Plans** and choose a featured tier. Give Free, Pro and Ultra unique public names. The game keeps the underlying subscriptions and customers. Rates come from your live model. Open or close tiers in Finance.
6. In **Assistant**, choose a name, welcome message, personality, appearance and conversation layout. Tap a sample question, or try “What is 45% of 280?” The assistant uses a local simulation of your live model or latest trained model.
7. Press **Review → Apply design**. Review shows the fee, resulting recognition and site status. You can keep editing or cancel. The circular arrow in the editor resets all draft edits. Closing with unsaved changes offers a discard option.

Publishing the storefront only opens it to simulated visitors in your game. No account, domain, real payment, AI provider or internet connection is necessary. Preview checkouts and test conversations never create customers. Test conversations clear when you leave the chat preview. Ask “What did I ask?” in a preview or offline Playground chat. Session recalls one previous prompt, Personal up to three and Archive up to six. Recall is scoped to the same local model and excludes attached files. It never transfers to an online provider.

## Turn visitors into customers

Close Studio, run the game for a day and return to **Traffic**. The graph tracks up to 14 days. The estimate uses the draft, while historical visits and signups come from the published site.

- **Try chat** favors free signups. **Plans first** favors paid conversions. **Read story** increases visits but sends fewer customers straight to checkout.
- **Friendly** fits Free. **Direct** fits Pro. **Expert** fits technical models. Reputation, recognition, model quality, uptime and prices affect the result.
- Visitors can browse before launch. A live model and open featured tier are necessary to sign up. Check service uptime and available inference capacity before advertising. New customers join the existing subscriber pool and can later leave.
- Lifetime signups record acquisitions, so the count can exceed current customers. Traffic never directly credits cash. The regular billing simulation handles income and load.

## Rebranding without losing progress

The first visual identity is free. With customers, changing the company name costs up to $8 million and lowers recognition by 30 points. Later changes to the primary color, symbol or visible logo lower recognition by 15 points and also carry a fee. The game uses the larger charge once for combined edits. Recognition recovers three points per simulated day. Existing models, customers and campuses remain in place.

Keep a backup before upgrading. A pre-4.4 save has no brand field and receives no site traffic until you opt in. Saving a design adds an optional validated brand record to that same company. Use a PNG, JPEG or WebP of up to 6 MiB and 16 megapixels, with neither dimension above 6,000 pixels. The game stores a 64 × 64 PNG copy inside saves and future backups. Anyone receiving an exported save can see it. Removing the logo from your current design leaves older backups unchanged.

## Verification

Run `npx vitest run src/brand/brand.test.ts` for seven checks covering older saves, cancellation and fees, featured tiers, population limits, malformed imports and offline conversation behavior. Isolated Chromium touch tests exercised the editor at 640 × 320, 844 × 390, 1366 × 768 and 390 × 844. These covered a rename, PNG selection, color presets, storefront activation, chat and applying changes. Android gallery integration still needs physical device verification.
