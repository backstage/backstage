import{j as e}from"./iframe-DkKyqtnf.js";import{C as t}from"./CodeSnippet-C3POkoBf.js";import{I as o}from"./InfoCard-DdIPUCHL.js";import"./preload-helper-PPVm8Dsz.js";import"./index-voEXv773.js";import"./CardContent-CgIAAGGm.js";import"./ErrorBoundary-lzSsrMq1.js";import"./ErrorPanel-BIvNlVZa.js";import"./WarningPanel-CwiuSu85.js";import"./ExpandMore-CMDKyYH8.js";import"./AccordionDetails-BZCJUcnG.js";import"./index-B9sM2jn7.js";import"./Collapse-DntwCxkE.js";import"./MarkdownContent-ZeQyI3H7.js";import"./makeStyles-DYCJ_7sQ.js";import"./Grid-CTcOqsiq.js";import"./List-VB9nXzOb.js";import"./ListContext-BHvqtCve.js";import"./ListItem-B8v6kMRa.js";import"./ListItemText-CtG4oPpU.js";import"./CopyTextButton-B16umiLP.js";import"./useCopyToClipboard-Drhwfnrx.js";import"./useMountedState-Ci40U0xs.js";import"./Tooltip-BvqcACg8.js";import"./useObjectRef-D8wa8JNz.js";import"./useOverlayTriggerState-BDe9D59u.js";import"./utils-DAGpLBEk.js";import"./filterDOMProps-DcWVPh56.js";import"./openLink-DpG4Olxn.js";import"./number-CdWKSGu_.js";import"./I18nProvider-DLmjN-vw.js";import"./useFocusRing-vAAO4-NG.js";import"./useControlledState-D6vuqDcP.js";import"./useTooltipTriggerState-CWqnvWo8.js";import"./animation-DT6XK8T4.js";import"./useHover-D7f4NjlW.js";import"./ButtonIcon-D1bsksSk.js";import"./Button-Dpk0USjr.js";import"./Label-CrQC5z4q.js";import"./Hidden-DqQ5SiCo.js";import"./useLabel-DzPhVi9R.js";import"./useLabels-C8sp1NFZ.js";import"./useButton-D7J8RYWt.js";import"./usePress-8ZS98_rM.js";import"./textSelection-DTeEebRz.js";import"./getMetaValue-BR4Hvyy1.js";import"./index-cilE16dX.js";import"./LinkButton-Dtk4ST7u.js";import"./Link-B25Jo3AL.js";import"./lodash-Bml4781p.js";import"./useApp-BtMOwPXO.js";import"./index-CgL8GESq.js";import"./useAnalytics-DbknWJVv.js";import"./Button-CaLcJ3jJ.js";import"./CardHeader-BNR0_Wln.js";import"./Separator-KU3Ajr1R.js";import"./Separator-LhXD5hR-.js";import"./CollectionBuilder-95Frlkyq.js";import"./CardActions-DRS0TtuD.js";import"./BottomLink-B6vSDeYv.js";import"./ArrowForward-CWtjZxlU.js";import"./Box-jHMQ9_E-.js";import"./styled-CyYXi80M.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
