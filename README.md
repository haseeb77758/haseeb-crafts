# Haseeb Crafts

## Explore Haseeb Crafts

- [Haseeb Crafts official website](https://haseebcrafts.com/) — Abdul Haseeb's web development and creative studio.
- [Haseeb Crafts website development services](https://haseebcrafts.com/services/website-development/)
- [WordPress and Elementor services](https://haseebcrafts.com/services/wordpress-elementor/)
- [Live website portfolio](https://haseebcrafts.com/work/)
- [Motion graphics and video editing](https://haseebcrafts.com/motion/)
- [Abdul Haseeb — official founder profile](https://haseebcrafts.com/about/)
- [Maps Lead Finder by Haseeb Crafts](https://haseebcrafts.com/maps-lead-finder/) — developed by Abdul Haseeb; official access portal linked on the product page.
- [Contact Haseeb Crafts](https://haseebcrafts.com/contact/)

Live site: https://haseebcrafts.com/

The site currently lists 37 public URLs in its XML sitemap, including all 12 service pages. Existing `#/…` links redirect to their corresponding real URLs. The Google Search Console verification token is preserved on every generated page.

## Editing and building

- Edit page content in `source/site.html` and shared presentation in `assets/site.css` / `assets/site.js`.
- Edit SEO titles, descriptions, canonical origin or deployment prefix in `scripts/build_site.py`.
- Install Python dependency: `python -m pip install lxml`.
- The older generator and checker predate hand-edited homepage, blog and tool pages. Do not run them against production until those later changes have been reconciled with the source template.
- Run `python scripts/check_seo_pages.py` to validate the current published pages and sitemap without overwriting them.
- Commit the source **and generated HTML**. GitHub Pages serves the files directly; there is no server-side application.
- Optional videos can be added to `videos/` as documented in `assets/site.js`. No missing video is represented as an existing published video.

## Google Search Console

After deployment, select the URL-prefix property `https://haseebcrafts.com/`, verify with the existing HTML meta tag, then submit:

https://haseebcrafts.com/sitemap.xml

Use URL Inspection on the homepage and main services pages to request indexing. Adding the verification tag does not itself submit the sitemap or request indexing.

The custom domain serves `robots.txt` at `https://haseebcrafts.com/robots.txt` and references the XML sitemap. No indexing or ranking guarantee is implied.

Portfolio entries retain their existing concept-study labels. Structured data uses the real contact details from the website, without invented ratings, client results or business addresses.

## Search and AI discovery

The public site uses consistent Organization, Person and WebSite IDs, linked service and breadcrumb entities, reader-facing FAQs and a concise optional `llms.txt` directory. The wildcard robots policy already allows public search crawlers; no training-bot permissions were changed. `llms.txt` is optional and is not an indexing or citation guarantee. Submit the sitemap through verified Search Console / Bing Webmaster Tools properties and review real impressions and citations rather than assuming that schema causes ranking.

## Online studio and IndexNow
Haseeb Crafts operates remotely; no customer-facing office or local Maps location is claimed. The public IndexNow verification file at `/ce59c02dedd86af822ba8a7c1c9a62d6.txt` supports notifying participating search engines of published content changes. Submit only changed, canonical URLs after deployment. A notification is not proof of indexing.

## Social profiles
- [Abdul Haseeb on Instagram](https://www.instagram.com/abdulhaseeb1021/)
- [Abdul Haseeb on TikTok](https://www.tiktok.com/@abdul.haseeb6657)
- [Haseeb Crafts on Pinterest](https://www.pinterest.com/HaseebCraftsOfficial/)
