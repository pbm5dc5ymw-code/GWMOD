import type { DbModule } from "@/lib/server/db/types"

import Breadcrumbs from "../breadcrumbs"
import Header from "../header"
import { termLabel } from "@/lib/semesters"

interface Props {
  module: DbModule
  currentYear: string
  currentSemester: string
  isCurrentOffering?: boolean
}

const ModsHeader = ({
  module,
  currentYear,
  currentSemester,
  isCurrentOffering = true
}: Props) => {
  return (
    <div className="space-y-3">
      <Breadcrumbs
        breadcrumbs={[
          { label: "Courses", href: "/classes" },
          {
            label: module.code,
            href: `/classes/${module.code}`
          }
        ]}
      />
      <Header
        title={`${module.code} ${module.title}`}
        subtitle={`${isCurrentOffering ? "Current offering" : "Last offered"}: ${termLabel(currentYear, currentSemester)}`}
      />
    </div>
  )
}

export default ModsHeader
