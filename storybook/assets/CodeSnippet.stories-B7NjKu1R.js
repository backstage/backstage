import{j as e}from"./iframe-CF0-AcsJ.js";import{C as t}from"./CodeSnippet-ToNcxpqi.js";import{I as o}from"./InfoCard-BHC6orws.js";import"./preload-helper-PPVm8Dsz.js";import"./index--PCeHsYN.js";import"./CardContent-5ZimnqKx.js";import"./ErrorBoundary-DQ_vMK9O.js";import"./ErrorPanel-s5j8qMok.js";import"./WarningPanel-Cl2F0WvW.js";import"./ExpandMore-CF_qFnGj.js";import"./AccordionDetails-DdiZ7RKj.js";import"./index-B9sM2jn7.js";import"./Collapse-CtSucsq0.js";import"./MarkdownContent-CY7LC-Qc.js";import"./makeStyles-BGlpbkx1.js";import"./Grid-0al6eVYl.js";import"./List-B2w4UnVg.js";import"./ListContext-B9I49c45.js";import"./ListItem-6fIdGV13.js";import"./ListItemText-C7alHFDZ.js";import"./CopyTextButton-CBMPp7-o.js";import"./useCopyToClipboard-8iBV2YzR.js";import"./useMountedState-CdsbrvaG.js";import"./Tooltip-zm4cMITr.js";import"./useObjectRef-ZjImbC00.js";import"./useOverlayTriggerState-DV9U9fnS.js";import"./utils-D4RJMG6x.js";import"./filterDOMProps-DsT7Nngk.js";import"./openLink-B85UO-Ar.js";import"./number-DfisxWep.js";import"./I18nProvider-CmJFJXK5.js";import"./useFocusRing-dmcimH-L.js";import"./useControlledState-CnBkzvGD.js";import"./useTooltipTriggerState-DoFVeSzS.js";import"./animation-B3dAYloo.js";import"./useHover-CXjPEJhp.js";import"./ButtonIcon-CYqvvRMz.js";import"./Button-DG-wkdPT.js";import"./Label-CHQuIh-q.js";import"./Hidden-BlahNl2H.js";import"./useLabel-C-VH0Da_.js";import"./useLabels-j2Tt06_b.js";import"./useButton-DobOT5jU.js";import"./usePress-B3oob9GW.js";import"./textSelection-BeOZBMs9.js";import"./getMetaValue-DDMPH0pv.js";import"./index-D9lW9pMt.js";import"./LinkButton-CBOevQDz.js";import"./Link-CnL7y5LB.js";import"./lodash--8JkhlNf.js";import"./useApp-DPK3ZAEz.js";import"./index-4ruC6-1e.js";import"./useAnalytics-BXOm7C1D.js";import"./Button-BbkgSt-q.js";import"./CardHeader-Cy9HWucw.js";import"./Separator-D69LCGMj.js";import"./Separator-D1CvN6z7.js";import"./CollectionBuilder-DUKLAZ6k.js";import"./CardActions-CaTOomGO.js";import"./BottomLink-DbgS8l0N.js";import"./ArrowForward-DKXRIiee.js";import"./Box-BgSOQ_Z8.js";import"./styled-DMis8aLC.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
`,i=()=>e.jsx(o,{title:"JavaScript example",children:e.jsx(t,{text:"const hello = 'World';",language:"javascript"})}),s=()=>e.jsx(o,{title:"JavaScript multi-line example",children:e.jsx(t,{text:r,language:"javascript"})}),a=()=>e.jsx(o,{title:"Show line numbers",children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})}),p=()=>e.jsxs(o,{title:"Overflow",children:[e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript"})}),e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})})]}),n=()=>e.jsxs(o,{title:"Multiple languages",children:[e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0}),e.jsx(t,{text:d,language:"typescript",showLineNumbers:!0}),e.jsx(t,{text:c,language:"python",showLineNumbers:!0})]}),m=()=>e.jsx(o,{title:"Copy Code",children:e.jsx(t,{text:r,language:"javascript",showCopyCodeButton:!0})});i.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"MultipleLines"};a.__docgenInfo={description:"",methods:[],displayName:"LineNumbers"};p.__docgenInfo={description:"",methods:[],displayName:"Overflow"};n.__docgenInfo={description:"",methods:[],displayName:"Languages"};m.__docgenInfo={description:"",methods:[],displayName:"CopyCode"};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript example">
    <CodeSnippet text="const hello = 'World';" language="javascript" />
  </InfoCard>`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript multi-line example">
    <CodeSnippet text={JAVASCRIPT} language="javascript" />
  </InfoCard>`,...s.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => <InfoCard title="Show line numbers">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
  </InfoCard>`,...a.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => <InfoCard title="Overflow">
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" />
    </div>
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    </div>
  </InfoCard>`,...p.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => <InfoCard title="Multiple languages">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    <CodeSnippet text={TYPESCRIPT} language="typescript" showLineNumbers />
    <CodeSnippet text={PYTHON} language="python" showLineNumbers />
  </InfoCard>`,...n.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => <InfoCard title="Copy Code">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showCopyCodeButton />
  </InfoCard>`,...m.parameters?.docs?.source}}};const we=["Default","MultipleLines","LineNumbers","Overflow","Languages","CopyCode"];export{m as CopyCode,i as Default,n as Languages,a as LineNumbers,s as MultipleLines,p as Overflow,we as __namedExportsOrder,Ie as default};
