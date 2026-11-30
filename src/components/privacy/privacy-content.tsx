import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"
import { cardVariants } from "@/components/ui/card"
import { TextLink } from "@/components/ui/text-link"
import Container from "@/components/container"
import Header, { SectionHeading } from "@/components/header"

const host = new URL(siteConfig.url).host
const issues = `${siteConfig.links.repo}/issues`

const PrivacyContent = () => {
  return (
    <Container size="sm" className="space-y-8">
      <div>
        <Header
          title="Privacy Policy"
          subtitle="Last updated: 30 November 2026"
        />
      </div>

      <p className="text-sm">
        This Privacy Policy describes how GWMods (&quot;we&quot;,
        &quot;us&quot;, or &quot;our&quot;) handles information when you use{" "}
        {host} (the &quot;Service&quot;). GWMods is a free, unofficial,
        open-source course and timetable planner for George Washington
        University students. It is not run by or affiliated with George
        Washington University. We do not require an account, we do not sell your
        data, and we do not show advertising.
      </p>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>The short version</SectionHeading>
        <ul className="list-outside list-disc pl-10">
          <li>
            Your timetables, favourites and settings stay in your own browser.
          </li>
          <li>
            We do not use analytics, tracking cookies or advertising tools.
          </li>
          <li>
            Our hosting provider, Cloudflare, keeps short-lived server logs, as
            almost every website host does.
          </li>
        </ul>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>What we collect</SectionHeading>

        <SectionHeading as="h3" className="mt-4">
          Data stored on your device
        </SectionHeading>

        <p>
          Your timetable plans, custom blocks, notes, favourite courses and
          display settings are saved in your browser&apos;s{" "}
          <strong>localStorage</strong>. They are not sent to our servers. If
          you create a share link, the plan is encoded in the link itself, so
          anyone you give the link to can see that plan. You can delete
          everything at any time by clearing this site&apos;s data in your
          browser.
        </p>

        <SectionHeading as="h3" id="analytics" className="mt-4">
          Analytics
        </SectionHeading>

        <p>
          GWMods does not currently run any analytics. The code can support
          Google Analytics or PostHog, but neither is turned on. If we ever turn
          one on, we will update this policy first, and the site will ask for
          your permission before any analytics run. Nothing runs until you
          accept.
        </p>

        <SectionHeading as="h3" className="mt-4">
          Server logs
        </SectionHeading>

        <p>
          GWMods is hosted on Cloudflare. When your browser requests a page,
          Cloudflare processes the request and keeps logs that can include your
          IP address, the page requested, the time, your browser&apos;s user
          agent and your approximate location. We use these logs only to keep
          the Service running and to investigate errors or abuse. They are kept
          for a short period under Cloudflare&apos;s log retention settings for
          our account. See{" "}
          <TextLink
            href="https://www.cloudflare.com/privacypolicy/"
            rel="external nofollow noopener"
            target="_blank">
            Cloudflare&apos;s Privacy Policy
          </TextLink>
          .
        </p>

        <SectionHeading as="h3" className="mt-4">
          Campus map
        </SectionHeading>

        <p>
          The campus map and the walking times between your classes are worked
          out in your browser from data served by our own site, so your
          timetable is not sent anywhere. The map does not use your
          device&apos;s location. If you switch to the Satellite or Hybrid view,
          the photos load directly from Esri&apos;s servers, so Esri receives
          your IP address and the part of the map you are viewing. See{" "}
          <TextLink
            href="https://www.esri.com/en-us/privacy/overview"
            rel="external nofollow noopener"
            target="_blank">
            Esri&apos;s Privacy Statement
          </TextLink>
          .
        </p>

        <SectionHeading as="h3" className="mt-4">
          Public API, open data and MCP server
        </SectionHeading>

        <p>
          The <TextLink href="/developers">developers page</TextLink> documents
          a free, read-only API, open data files and an MCP server for AI
          assistants, all with GW course, section and exam data. They contain no
          personal data and need no account or key. To limit abuse, Cloudflare
          counts requests per IP address; we do not store those addresses or
          counts ourselves. For each MCP call we log the tool name, the result
          status, how long it took, and the name of the connecting client. We do
          not log what was searched for. The AI assistant you connect is a
          separate service, and what you tell it is handled by its provider
          under that provider&apos;s own privacy policy.
        </p>

        <SectionHeading as="h3" className="mt-4">
          AI assistants in your browser (WebMCP, developer preview)
        </SectionHeading>

        <p>
          In a browser that supports WebMCP, an AI assistant you use can call
          tools GWMods offers on the page, such as searching courses or changing
          your saved timetables. These tools run in your browser on the data
          stored there and do not send your plans to our servers. The assistant
          itself is a separate service, and what it reads and what you tell it
          is handled by its provider.
        </p>

        <SectionHeading as="h3" className="mt-4">
          Feedback
        </SectionHeading>

        <p>
          When the feedback form is enabled and you submit it, we receive your
          message, your email address if you choose to give one, and your
          timetables and settings only if you turn on &quot;Include my timetable
          data&quot;. The submission is sent as an email to the GWMods
          maintainer through Resend, an email delivery service, and is not
          stored in a database. We use it only to read and act on your feedback.
          You can also report problems publicly through{" "}
          <TextLink
            href={issues}
            rel="external nofollow noopener"
            target="_blank">
            GitHub issues
          </TextLink>
          , which are covered by GitHub&apos;s privacy policy.
        </p>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>Cookies</SectionHeading>

        <p>
          GWMods does not set cookies. Cloudflare may set strictly necessary
          cookies to protect the site from bots and abuse. Your saved plans and
          settings use localStorage, not cookies.
        </p>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>Course data</SectionHeading>

        <p>
          Course, section and exam information comes from George Washington
          University&apos;s public Schedule of Classes and Final Exam Schedule.
          It includes instructors&apos; names as GW publishes them. It does not
          include any information about students.
        </p>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>Who processes data</SectionHeading>

        <ul className="list-outside list-disc pl-10">
          <li>
            <strong>Cloudflare</strong> hosts the Service and keeps server logs.
            It operates worldwide, including in the United States.
          </li>
          <li>
            <strong>Resend</strong> delivers feedback emails, when the feedback
            form is enabled.
          </li>
          <li>
            <strong>Esri</strong> serves satellite photos, only when you choose
            the Satellite or Hybrid map view.
          </li>
        </ul>

        <p>We do not share your information with anyone else.</p>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>Your choices and rights</SectionHeading>

        <p>
          You control the data on your device and can delete it by clearing this
          site&apos;s data in your browser. Depending on where you live, you may
          have rights to access, correct or delete personal data we hold about
          you, such as a feedback email. Because GWMods has no accounts, we hold
          very little. To make a request, open a{" "}
          <TextLink
            href={issues}
            rel="external nofollow noopener"
            target="_blank">
            GitHub issue
          </TextLink>{" "}
          or use the <TextLink href="/feedback">feedback page</TextLink>.
        </p>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>Children&apos;s privacy</SectionHeading>

        <p>
          The Service is meant for university students and is not directed at
          children under 13. We do not knowingly collect personal information
          from anyone under 13.
        </p>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>Links to other websites</SectionHeading>

        <p>
          The Service links to other websites, such as GW&apos;s own schedule
          pages. We are not responsible for their content or privacy practices.
        </p>
      </section>

      <section className={cn(cardVariants(), "space-y-3 p-5 text-sm")}>
        <SectionHeading>Changes to this policy</SectionHeading>

        <p>
          We may update this policy. Changes are shown by the &quot;Last
          updated&quot; date at the top of this page. If we start collecting
          anything new, such as analytics, we will update this policy before we
          do.
        </p>
      </section>
    </Container>
  )
}

export default PrivacyContent
