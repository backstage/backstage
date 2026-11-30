import{j as e}from"./iframe-DEE2ntX9.js";import{C as t}from"./CodeSnippet-D7WXlQmJ.js";import{I as o}from"./InfoCard-Dm8AOa69.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DgUwyWk_.js";import"./CardContent-Dys92MTI.js";import"./ErrorBoundary-D6GqjlM-.js";import"./ErrorPanel-MV2Z7t7r.js";import"./WarningPanel-YxdUX2HS.js";import"./ExpandMore-7mwIi6Gp.js";import"./AccordionDetails-DMtN95pJ.js";import"./index-B9sM2jn7.js";import"./Collapse-BnyZYSUq.js";import"./MarkdownContent-CEY0zkCf.js";import"./makeStyles-CdyX-W-o.js";import"./Grid-DzYeqkKw.js";import"./List-BAO2IlFS.js";import"./ListContext-ppFDCuFR.js";import"./ListItem-Bkq2ewJL.js";import"./ListItemText-DD2lZ_8E.js";import"./CopyTextButton-CumgiD3J.js";import"./useCopyToClipboard-CgJ2iNQo.js";import"./useMountedState-DvW0VLFc.js";import"./Tooltip-aamtZTMx.js";import"./useObjectRef-DuWtVpWa.js";import"./useOverlayTriggerState-CNh_40gw.js";import"./utils-B1B27vMU.js";import"./useFocusRing-nhQpDwi9.js";import"./number-k-X4nBqu.js";import"./I18nProvider-i9_XOPpi.js";import"./useControlledState--PPa3adX.js";import"./useTooltipTriggerState-DmhS9Kww.js";import"./animation-BDfcdPPX.js";import"./useHover-BKxoqtDF.js";import"./ButtonIcon-czjx82sE.js";import"./Button-1-ZPT8s_.js";import"./Label-BKfkKIGK.js";import"./Hidden-B-8ILQrm.js";import"./useLabel-bP1Bvbai.js";import"./useLabels-DSIwTtOS.js";import"./useButton-Bt-6yObf.js";import"./usePress-C0d3RHq4.js";import"./textSelection-PLqaCGUS.js";import"./getMetaValue-DAjHZOEB.js";import"./index-LfhxIpwK.js";import"./LinkButton-DFqPUWYa.js";import"./Link-DZoXW6bk.js";import"./lodash-D-NQFeE8.js";import"./useApp-DgTx3qTy.js";import"./index-BR6knnln.js";import"./useAnalytics-DG-d0FU2.js";import"./Button-BPazm_2M.js";import"./CardHeader-Cw0L7f7k.js";import"./Divider-d9wnwYk4.js";import"./CardActions-q6j1jKI7.js";import"./BottomLink-GoPg_76r.js";import"./ArrowForward-QJaUIVDr.js";import"./Box-oy3uXA8J.js";import"./styled-DxyUEIWH.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
