import{j as e}from"./iframe-BlsQALJt.js";import{C as t}from"./CodeSnippet-CNv-JH9o.js";import{I as o}from"./InfoCard-C2JwLA0K.js";import"./preload-helper-PPVm8Dsz.js";import"./index-B1-Wq1so.js";import"./CardContent-COdpAmIf.js";import"./ErrorBoundary-BX-RhXUs.js";import"./ErrorPanel-D9mSmQwS.js";import"./WarningPanel-BOWJk_eM.js";import"./ExpandMore-BDOn3x3a.js";import"./AccordionDetails-qQ3v71YP.js";import"./index-B9sM2jn7.js";import"./Collapse-BSHh2hbZ.js";import"./MarkdownContent-xWmQdzIV.js";import"./makeStyles-DPymSw3k.js";import"./Grid-8KbsEndC.js";import"./List-ChbzmSdt.js";import"./ListContext-BhlUKCac.js";import"./ListItem-BNJbMyMI.js";import"./ListItemText-BHCxYvY_.js";import"./CopyTextButton-BJKgilR9.js";import"./useCopyToClipboard-CqRwn6vO.js";import"./useMountedState-C45qrOPf.js";import"./Tooltip-D7vbWSRw.js";import"./useObjectRef-C-PaOWek.js";import"./useOverlayTriggerState-VohiCDOk.js";import"./utils-DhCTgjKc.js";import"./filterDOMProps-DJ9FDx8P.js";import"./openLink-DVq0sGc2.js";import"./number-BU7AL9Ha.js";import"./I18nProvider-DaLYAJ2W.js";import"./useFocusRing-CXx5C-tO.js";import"./useControlledState-BsBbttZv.js";import"./useTooltipTriggerState-D6I2UTfC.js";import"./animation-CXfdrkBG.js";import"./useHover-DnsSLGHH.js";import"./ButtonIcon-BbERL3j2.js";import"./Button-B2ypuVEg.js";import"./Label-CJg8VzeF.js";import"./Hidden-DXJcQnBi.js";import"./useLabel-ByC4Ex2X.js";import"./useLabels-C6hfL6xH.js";import"./useButton-CsXA3phW.js";import"./usePress-BzC7Lco5.js";import"./textSelection-BTb7mPY-.js";import"./getMetaValue-BDK8c999.js";import"./index-Dvlul1XW.js";import"./LinkButton-Bo5h7AP-.js";import"./Link-CRdVRrHi.js";import"./lodash-CMkOwGGw.js";import"./useApp-a73NJJpN.js";import"./index-BgevpaSF.js";import"./useAnalytics-DhmHcXjZ.js";import"./Button-Bj-NV9V6.js";import"./CardHeader-Bpu4pjb0.js";import"./Separator-CUW--i2n.js";import"./Separator-C80H9OsL.js";import"./CollectionBuilder-Bw8_2A04.js";import"./CardActions-ZCRcd18E.js";import"./BottomLink-BMOwRGyG.js";import"./ArrowForward-CVzKGrtu.js";import"./Box-DpVVQf1Z.js";import"./styled-CfP5hA9z.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
