import{j as e}from"./iframe-BZBObgiA.js";import{C as t}from"./CodeSnippet-BHa83Pf1.js";import{I as o}from"./InfoCard-Bz3eAf1b.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CNrH1smk.js";import"./CardContent-CbZstDQu.js";import"./ErrorBoundary-D_ijzKuh.js";import"./ErrorPanel-DmNJVj65.js";import"./WarningPanel-Dx_IdE13.js";import"./ExpandMore-BxX94Zg9.js";import"./AccordionDetails-CU_zfc54.js";import"./index-B9sM2jn7.js";import"./Collapse-UJeu90Gj.js";import"./MarkdownContent-CfUNJS9G.js";import"./makeStyles-drSQGLLH.js";import"./Grid-CftrESZV.js";import"./List-bIT8nTf-.js";import"./ListContext-Dz8cW78l.js";import"./ListItem-90uLtDEQ.js";import"./ListItemText-IbXCG5A1.js";import"./CopyTextButton-BJWdtK7U.js";import"./useCopyToClipboard-C3_smziw.js";import"./useMountedState-BA5AyW1E.js";import"./Tooltip-DlO4e2-_.js";import"./useObjectRef-DBH6oAW6.js";import"./useOverlayTriggerState-DVcYvQCB.js";import"./utils-C1B7bEcI.js";import"./useFocusRing-DsawDYzN.js";import"./number-DbrPlcyt.js";import"./I18nProvider-dShRF4M4.js";import"./useControlledState-CDwW8Mx5.js";import"./useTooltipTriggerState-D0Xn0h01.js";import"./animation-D4IYHC0x.js";import"./useHover-CCuEBajy.js";import"./ButtonIcon-C1OEytVm.js";import"./Button-WzWbdkZ-.js";import"./Label-DjVxMlQz.js";import"./Hidden-Bx8Iwlrt.js";import"./useLabel-Bxw0mHd3.js";import"./useLabels-BSrgJ2w7.js";import"./useButton-CinB0lSH.js";import"./usePress-ImiIimTs.js";import"./textSelection-C-REC0DQ.js";import"./getMetaValue-DLcarffs.js";import"./index-BMza9I0G.js";import"./LinkButton-BXKuk0Ed.js";import"./Link-9C0ZPH1r.js";import"./lodash-Kht4WEvb.js";import"./useApp-CsgSpmto.js";import"./index-BogpzMTj.js";import"./useAnalytics-Be6Ju6f6.js";import"./Button-Dd083dIa.js";import"./CardHeader-Cysa5w35.js";import"./Divider-C0QueyKR.js";import"./CardActions-C3s-G7k9.js";import"./BottomLink-CgFY2DvB.js";import"./ArrowForward-BxHxh4KR.js";import"./Box-CmmHBkSw.js";import"./styled-TyPmbUnR.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
const world = "World";

const greet = person => greeting + " " + person + "!";

greet(world);
`,d=`const greeting: string = "Hello";
const world: string = "World";

const greet = (person: string): string => greeting + " " + person + "!";

greet(world);
`,c=`greeting = "Hello"
world = "World"

def greet(person):
    return f"{greeting} {person}!"

greet(world)
`,i=()=>e.jsx(o,{title:"JavaScript example",children:e.jsx(t,{text:"const hello = 'World';",language:"javascript"})}),s=()=>e.jsx(o,{title:"JavaScript multi-line example",children:e.jsx(t,{text:r,language:"javascript"})}),a=()=>e.jsx(o,{title:"Show line numbers",children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})}),n=()=>e.jsxs(o,{title:"Overflow",children:[e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript"})}),e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})})]}),p=()=>e.jsxs(o,{title:"Multiple languages",children:[e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0}),e.jsx(t,{text:d,language:"typescript",showLineNumbers:!0}),e.jsx(t,{text:c,language:"python",showLineNumbers:!0})]}),m=()=>e.jsx(o,{title:"Copy Code",children:e.jsx(t,{text:r,language:"javascript",showCopyCodeButton:!0})});i.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"MultipleLines"};a.__docgenInfo={description:"",methods:[],displayName:"LineNumbers"};n.__docgenInfo={description:"",methods:[],displayName:"Overflow"};p.__docgenInfo={description:"",methods:[],displayName:"Languages"};m.__docgenInfo={description:"",methods:[],displayName:"CopyCode"};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript example">
    <CodeSnippet text="const hello = 'World';" language="javascript" />
  </InfoCard>`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript multi-line example">
    <CodeSnippet text={JAVASCRIPT} language="javascript" />
  </InfoCard>`,...s.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => <InfoCard title="Show line numbers">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
  </InfoCard>`,...a.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => <InfoCard title="Overflow">
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" />
    </div>
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    </div>
  </InfoCard>`,...n.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => <InfoCard title="Multiple languages">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    <CodeSnippet text={TYPESCRIPT} language="typescript" showLineNumbers />
    <CodeSnippet text={PYTHON} language="python" showLineNumbers />
  </InfoCard>`,...p.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => <InfoCard title="Copy Code">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showCopyCodeButton />
  </InfoCard>`,...m.parameters?.docs?.source}}};const he=["Default","MultipleLines","LineNumbers","Overflow","Languages","CopyCode"];export{m as CopyCode,i as Default,p as Languages,a as LineNumbers,s as MultipleLines,n as Overflow,he as __namedExportsOrder,fe as default};
