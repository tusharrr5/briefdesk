# Tushar Bhojwani — Developer Portfolio

Static, minimalist developer portfolio built with semantic HTML and CSS, featuring **Briefdesk** and verified GitHub projects.

## Custom Domain Architecture (Recommended)

Once you are ready to connect a personal domain:

1. **Root Domain (`yourdomain.dev`):** Deploy this `portfolio/` directory to Vercel or GitHub Pages and point the root apex/www DNS records (`A` / `CNAME`) to the portfolio deployment.
2. **Briefdesk Subdomain (`briefdesk.yourdomain.dev`):** Add `briefdesk.yourdomain.dev` under **Vercel -> Briefdesk Project -> Settings -> Domains** and create a `CNAME` record pointing `briefdesk` to `cname.vercel-dns.com`.
3. Update the `Live Deployment` link in `portfolio/index.html` to `https://briefdesk.yourdomain.dev`.
