import CodeEditor from "./CodeEditor";
import CodePreview from "./CodePreview";
import { SandpackProvider } from "@codesandbox/sandpack-react";
import useProjectStore from "./state/ProjectStore";


export default function ReactSandboxEnvironment({ view }: { view: "editor" | "preview" }) {
  const { getProject } = useProjectStore();

  const files: Record<string, { code: string; hidden?: boolean }> = Object.fromEntries(
    (getProject()?.files || []).map((file) => [ `/${file.name}`, { code: file.content } ])
  );

  // 2) Hozzáadjuk a prebuilt Tailwind CSS-t, csak a preview-hoz (hidden, nem látszik az editorban)



  if (!files["/tsconfig.json"]) {
    files["/tsconfig.json"] = {
      code: JSON.stringify({
        compilerOptions: {
          target: "ESNext",
          module: "ESNext",
          jsx: "react-jsx",
          moduleResolution: "Node",
          esModuleInterop: true,
          strict: true,
          skipLibCheck: true,
        },
        include: ["./*"],
      }, null, 2),
    };
  }

  if (!files["/package.json"]) {
    files["/package.json"] = {
      code: JSON.stringify({
        name: "sandbox-react",
        version: "1.0.0",
        main: "index.tsx",
        dependencies: {
          react: "latest",
          "react-dom": "latest",
        },
      }, null, 2),
    };
  }

  return (
    <div className="flex-1 w-full h-full overflow-hidden">
      <SandpackProvider
        options={{
          bundlerURL: "https://sandpack-bundler.codesandbox.io",
          autoReload: true,
          autorun: true,
          recompileMode: "immediate",
        }}
        key={getProject()?.id || "new-project"}
        files={files}
        customSetup={{
          entry: "/src/main.tsx",
          dependencies: {
            react: "latest",
            "react-dom": "latest",
            "react-router-dom": "latest",
          },
        }}
      >
        {view === "editor" ? <CodeEditor /> : <CodePreview />}
      </SandpackProvider>
    </div>
  );
}
