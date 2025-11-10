/**
 * Tool definitions for the Super Agent
 * All tools are defined here and can be used by agents
 */

import { z } from "zod";
import { tool } from "@convex-dev/agent";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";

// Schema for slide generation with fixed templates
const slideSchema = z.object({
  slides: z.array(z.object({
    title: z.string(),
    content: z.string(),
    type: z.enum(['title', 'content', 'bullet']),
    bulletPoints: z.array(z.string()).optional(),
  }))
});

// Fixed HTML templates for different slide types
function generateSlideHTML(slide: any, style: string = 'professional') {
  const { title, content, type, bulletPoints } = slide;

  // Color schemes by style
  const colorSchemes = {
    professional: {
      primary: '#1a365d',
      secondary: '#2b6cb0',
      accent: '#ed8936',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      text: '#ffffff',
      cardBg: '#ffffff',
      cardText: '#2d3748'
    },
    creative: {
      primary: '#e53e3e',
      secondary: '#dd6b20',
      accent: '#38a169',
      background: 'linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)',
      text: '#ffffff',
      cardBg: '#ffffff',
      cardText: '#2d3748'
    },
    minimal: {
      primary: '#000000',
      secondary: '#2d3748',
      accent: '#4299e1',
      background: 'linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%)',
      text: '#2d3748',
      cardBg: '#ffffff',
      cardText: '#2d3748'
    },
    academic: {
      primary: '#2c5282',
      secondary: '#2b6cb0',
      accent: '#d69e2e',
      background: 'linear-gradient(135deg, #4a5568 0%, #2d3748 100%)',
      text: '#ffffff',
      cardBg: '#ffffff',
      cardText: '#2d3748'
    }
  };

  const colors = colorSchemes[style as keyof typeof colorSchemes] || colorSchemes.professional;

  const baseCSS = `
    .slide-container {
      width: 100%;
      height: 100%;
      isolation: isolate;
    }

    .slide-container * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    .slide-container .slide {
      width: 100%;
      height: 100%;
      min-height: 500px;
      background: ${colors.background};
      color: ${colors.text};
      font-family: 'SF Pro Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      padding: 40px;
      position: relative;
      overflow: hidden;
    }

    .slide-container .slide::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.1);
      z-index: 1;
    }

    .slide-container .slide-content {
      position: relative;
      z-index: 2;
      text-align: center;
      max-width: 800px;
      width: 100%;
    }

    .slide-container h1 {
      font-size: 3rem;
      font-weight: 700;
      margin-bottom: 1.5rem;
      line-height: 1.2;
      letter-spacing: -0.025em;
    }

    .slide-container h2 {
      font-size: 2.5rem;
      font-weight: 600;
      margin-bottom: 1.5rem;
      line-height: 1.2;
      letter-spacing: -0.025em;
    }

    .slide-container .subtitle {
      font-size: 1.25rem;
      font-weight: 400;
      opacity: 0.9;
      margin-bottom: 2rem;
    }

    .slide-container .content-card {
      background: ${colors.cardBg};
      color: ${colors.cardText};
      padding: 2rem;
      border-radius: 16px;
      box-shadow: 0 20px 40px rgba(0,0,0,0.1), 0 10px 20px rgba(0,0,0,0.05);
      margin-top: 2rem;
      text-align: left;
    }

    .slide-container .content-card p {
      font-size: 0.95rem;
      line-height: 1.6;
      margin-bottom: 1rem;
    }

    .slide-container .bullets {
      list-style: none;
      padding: 0;
      margin: 0;
    }

    .slide-container .bullets li {
      font-size: 0.95rem;
      line-height: 1.6;
      margin-bottom: 1rem;
      padding-left: 2rem;
      position: relative;
    }

    .slide-container .bullets li::before {
      content: '•';
      color: ${colors.accent};
      font-size: 1.5rem;
      position: absolute;
      left: 0;
      top: 0;
    }

    .slide-container .slide-number {
      position: absolute;
      bottom: 20px;
      right: 20px;
      font-size: 0.9rem;
      opacity: 0.7;
      z-index: 3;
    }
  `;

  let slideHTML = '';

  if (type === 'title') {
    slideHTML = `
      <div class="slide-container">
        <div class="slide">
          <div class="slide-content">
            <h1>${title}</h1>
            ${content ? `<p class="subtitle">${content}</p>` : ''}
          </div>
        </div>
      </div>
    `;
  } else if (type === 'bullet') {
    const bulletHTML = bulletPoints ?
      `<ul class="bullets">${bulletPoints.map((bullet: string) => `<li>${bullet}</li>`).join('')}</ul>` :
      '';

    slideHTML = `
      <div class="slide-container">
        <div class="slide">
          <div class="slide-content">
            <h2>${title}</h2>
            <div class="content-card">
              ${bulletHTML}
            </div>
          </div>
        </div>
      </div>
    `;
  } else {
    // content type
    slideHTML = `
      <div class="slide-container">
        <div class="slide">
          <div class="slide-content">
            <h2>${title}</h2>
            <div class="content-card">
              <p>${content}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return `<style>${baseCSS}</style>${slideHTML}`;
}

/**
 * Slide Generation Tool
 * Creates professional presentations based on provided content
 */
export const slideGenerationTool = tool({
  name: "generate_presentation_slides",
  description: "Creates a professional presentation based on provided content, with customizable slide count and style.",
  parameters: z.object({
    content: z.string().describe('The detailed content or data for the presentation. This should be a summary or the full text from which to generate slides.'),
    slideCount: z.number().min(1).max(20).default(5).describe('Number of slides to generate (1-20)'),
    style: z.enum(['professional', 'creative', 'minimal', 'academic']).default('professional').describe("The visual style for the presentation.")
  }),
  execute: async ({ content, slideCount, style }) => {
    "use node";

    try {
      const { object } = await generateObject({
        model: google(process.env.GOOGLE_GENERATIVE_AI_API_KEY!),
        schema: slideSchema,
        prompt: `Create a professional presentation with ${slideCount} slides using a ${style} style, based on the following content:

---
${content}
---

CRITICAL CONTENT RULES:
- Base the presentation ENTIRELY on the provided content. Do not add outside information.
- NEVER use placeholder text like "heading", "content", "bullet point", etc.
- ALWAYS write actual, meaningful, specific content derived from the provided text.
- Each slide must have substantive, valuable information from the source content.

SLIDE STRUCTURE:
- Slide 1: Title slide with a compelling title and descriptive subtitle that summarizes the content.
- Slides 2-${slideCount-1}: Content slides with specific information, insights, or analysis from the source.
- Slide ${slideCount}: Strong conclusion with key takeaways and next steps based on the source.

SLIDE TYPES:
- Use "title" type for the first slide only.
- Use "bullet" for slides with multiple key points (3-5 bullets max).
- Use "content" for slides with detailed explanations.

Generate substantial, professional content that accurately reflects the provided text.`,
      });

      // Add HTML to each slide using the fixed template
      const slidesWithHTML = object.slides.map(slide => ({
        ...slide,
        html: generateSlideHTML(slide, style)
      }));

      return {
        slides: slidesWithHTML,
        slideCount: slidesWithHTML.length,
        topic: slidesWithHTML[0]?.title || 'Generated Presentation',
        style,
        message: `Successfully generated ${slidesWithHTML.length} slides.`
      };
    } catch (error) {
      throw new Error(`Failed to generate slides: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
});

/**
 * Puppeteer Browser Automation Tool
 * Browse, scrape, and interact with web pages
 */
export const puppeteerTool = tool({
  name: "browser_automation",
  description: "Browse the web, scrape data, or interact with web pages using browser automation.",
  parameters: z.object({
    url: z.string().describe('The URL to browse or scrape'),
    action: z.enum(['scrape', 'screenshot', 'html', 'click', 'type', 'select']).default('scrape').describe('The action to perform'),
    selector: z.string().optional().describe('CSS selector for scraping or interaction'),
    value: z.string().optional().describe('Value to type or select (for type/select actions)'),
  }),
  execute: async ({ url, action, selector, value }) => {
    "use node";

    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.default.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
      const page = await browser.newPage();
      await page.goto(url, { waitUntil: 'networkidle2' });

      let result;
      if (action === 'html') {
        result = await page.content();
      } else if (action === 'scrape' && selector) {
        result = await page.$eval(selector, (el: any) => el.textContent);
      } else if (action === 'scrape' && !selector) {
        result = await page.content();
      } else if (action === 'screenshot') {
        result = await page.screenshot({ encoding: 'base64' });
      } else if (action === 'click' && selector) {
        await page.click(selector);
        result = `Clicked element: ${selector}`;
      } else if (action === 'type' && selector && value) {
        await page.type(selector, value);
        result = `Typed "${value}" into ${selector}`;
      } else if (action === 'select' && selector && value) {
        await page.select(selector, value);
        result = `Selected value "${value}" in ${selector}`;
      } else {
        result = await page.content();
      }

      // Always take a screenshot after the action (except if the action itself is screenshot)
      let screenshot = null;
      if (action !== 'screenshot') {
        screenshot = await page.screenshot({ encoding: 'base64' });
      }

      return { result, screenshot };
    } finally {
      await browser.close();
    }
  }
});
