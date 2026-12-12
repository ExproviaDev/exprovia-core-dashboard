import { permanentRedirect } from 'next/navigation';

/** Old address of the solution categories page: keep bookmarks working */
export default function OldSolutionGroupsPage() {
  permanentRedirect('/solutions/categories');
}
