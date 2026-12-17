import{j as e}from"./iframe-BFv1KBRp.js";import{C as t}from"./CodeSnippet-BeH2prSl.js";import{I as o}from"./InfoCard-BqP2_mhZ.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Di3VzuL0.js";import"./CardContent-BBfN2A7Q.js";import"./ErrorBoundary-CBxsaSFc.js";import"./ErrorPanel-Us7xxcYp.js";import"./WarningPanel-XyH4e6_y.js";import"./ExpandMore-yGJQdp56.js";import"./AccordionDetails-yo8upIkX.js";import"./index-B9sM2jn7.js";import"./Collapse-8MvL4Nsc.js";import"./MarkdownContent-IdN-Fm00.js";import"./makeStyles-CPVujuya.js";import"./Grid-DEav0Irs.js";import"./List-BT6fCg45.js";import"./ListContext-gOWPC7xb.js";import"./ListItem-BAqsZ4EW.js";import"./ListItemText-BO6chfkQ.js";import"./CopyTextButton-kV0gp22V.js";import"./useCopyToClipboard-BnXo7m1l.js";import"./useMountedState-CqY_z4Ry.js";import"./Tooltip-DBpxHjTr.js";import"./useObjectRef-CwKriYXh.js";import"./useOverlayTriggerState-CnMZFSTY.js";import"./utils-BeXR6yW7.js";import"./filterDOMProps-CpvZMjAh.js";import"./openLink-J4TW872W.js";import"./number-DO4mQ6LA.js";import"./I18nProvider-BJd2_UjS.js";import"./useFocusRing-BtxMrs4Y.js";import"./useControlledState-DyVL--oe.js";import"./useTooltipTriggerState-CDTx7dki.js";import"./animation-FJIYDZX_.js";import"./useHover-5yLYWVSb.js";import"./ButtonIcon-BojQf-NG.js";import"./Button-jGe_TcnO.js";import"./Label-BWX2huP6.js";import"./Hidden-BXeSsnUB.js";import"./useLabel-B42r5W8T.js";import"./useLabels-B7pOfBFj.js";import"./useButton-Cty3_2Fs.js";import"./usePress-DAa9TE0W.js";import"./textSelection-D8Et-JPN.js";import"./getMetaValue-wJYx8Y2w.js";import"./index-F5Z7CdUs.js";import"./LinkButton-DJfc-w4J.js";import"./Link-CGSmK-g1.js";import"./lodash-gKJT__ud.js";import"./useApp-CKuEl0YG.js";import"./index-DhlBhLYj.js";import"./useAnalytics-DrKQtBJH.js";import"./Button-BrvkBPkJ.js";import"./CardHeader-bglKOJRr.js";import"./Separator-Bd_tiDzq.js";import"./Separator-Ca1UvbFG.js";import"./CollectionBuilder-DjvLRScM.js";import"./CardActions-BEKzsVOJ.js";import"./BottomLink-QAQs2Uqb.js";import"./ArrowForward-Bza_PXjQ.js";import"./Box-1F2-PrOu.js";import"./styled-B9BZWCfL.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
