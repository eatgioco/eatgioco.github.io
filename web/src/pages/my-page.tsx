import { Person } from "@/areas/organization/person-page"

/** One's own page: the same as anybody's, with only what is mine to change. */
export function MyPage() {
  return <Person mine />
}
