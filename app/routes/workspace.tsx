import WorkspaceModule from "~/features/workspace/pages/WorkspaceModule"


export function meta() {
  return [
    { title: 'Workspace Home' },
    { name: 'Workspace Home module', content: 'Este es el Workspace home' },
  ]
}

export default function Workspace() {
  return <WorkspaceModule />
}
