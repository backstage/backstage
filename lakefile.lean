import Lake
open Lake DSL System

require velvet from "../velvet"
require LemmaScript from "../LemmaScript"

package backstage where
  leanOptions := #[⟨`pp.unicode.fun, true⟩]

/-- Stage the Lean artifacts for every source listed in `LemmaScript-files.txt`
into one directory, so their source-adjacent imports resolve regardless of
which package they live in. Returns the staged module names. -/
def lemmaScriptModules : IO (Array Lean.Name) := do
  let manifest ← IO.FS.readFile "LemmaScript-files.txt"
  let sourceFiles := manifest.splitOn "\n"
    |>.filterMap (fun line =>
      (String.splitToList line Char.isWhitespace |>.filter (!·.isEmpty)).head?)
  let stagingDir : FilePath := ".lemmascript" / "lean"
  IO.FS.createDirAll stagingDir
  let mut modules : Array Lean.Name := #[]
  let mut seen : List (String × FilePath) := []
  for source in sourceFiles do
    let sourcePath : FilePath := source
    for extension in ["types.lean", "def.lean", "spec.lean", "proof.lean"] do
      let sourceFile := sourcePath.withExtension extension
      if (← sourceFile.pathExists) then
        match sourceFile.fileName, sourceFile.fileStem with
        | some fileName, some stem =>
          if let some other := seen.lookup fileName then
            if other != sourceFile then
              throw <| IO.userError
                s!"LemmaScript module name collision: {other} and {sourceFile}"
          else
            seen := (fileName, sourceFile) :: seen
            let contents ← IO.FS.readFile sourceFile
            let destination := stagingDir / fileName
            let write ← if (← destination.pathExists) then do
              pure ((← IO.FS.readFile destination) != contents)
            else
              pure true
            if write then
              IO.FS.writeFile destination contents
            modules := modules.push (Lean.Name.mkSimple stem)
        | _, _ => pure ()
  return modules

@[default_target]
lean_lib LemmaScriptProofs where
  srcDir := ".lemmascript" / "lean"
  roots := run_io lemmaScriptModules