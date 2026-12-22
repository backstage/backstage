import{j as e}from"./iframe-XwtndbO8.js";import{C as t}from"./CodeSnippet-C-6DDRXM.js";import{I as o}from"./InfoCard-Dyw1zyxq.js";import"./preload-helper-PPVm8Dsz.js";import"./index-cX39nONS.js";import"./CardContent-BHFwdlig.js";import"./ErrorBoundary-CZWxwspF.js";import"./ErrorPanel-u2I5P5J8.js";import"./WarningPanel-BGOYGosj.js";import"./ExpandMore-SHOKWKio.js";import"./AccordionDetails-CUK791uC.js";import"./index-B9sM2jn7.js";import"./Collapse-CwVePwAT.js";import"./MarkdownContent-TIVx93Z4.js";import"./makeStyles-DqfOfnte.js";import"./Grid-D513z6rC.js";import"./List-DAY2n_AX.js";import"./ListContext-BWQv0Cvv.js";import"./ListItem-j4hLsm1-.js";import"./ListItemText-CS3wwM6B.js";import"./CopyTextButton-M-yz7RjK.js";import"./useCopyToClipboard-CGJbkDob.js";import"./useMountedState-DHQuN0u5.js";import"./Tooltip-z8yszrEW.js";import"./useObjectRef-BEP1v8vl.js";import"./useOverlayTriggerState-DWa3m2IM.js";import"./utils-BhIf5lxl.js";import"./filterDOMProps-CpuExmp7.js";import"./openLink-BRPB1VdZ.js";import"./number-CChR3gIQ.js";import"./I18nProvider-DJq88i7z.js";import"./useFocusRing-CraH8IUt.js";import"./useControlledState-1v6WQkue.js";import"./useTooltipTriggerState-DKTem69w.js";import"./animation-vgNRjuAj.js";import"./useHover-DIsnItk4.js";import"./ButtonIcon-i0jClRKA.js";import"./Button-DaLl8OOj.js";import"./Label-B9lWQlbY.js";import"./Hidden-Bc8osCFO.js";import"./useLabel-rfs9Oqx0.js";import"./useLabels-B9dVp-_0.js";import"./useButton-Cxkueug1.js";import"./usePress-DQK1N1pn.js";import"./textSelection-DTK5H4H6.js";import"./getMetaValue-BnQKwjI_.js";import"./index-DU8jizSs.js";import"./LinkButton-BiaokCmS.js";import"./Link-CEuQ2dCm.js";import"./lodash-DuAVa9O4.js";import"./useApp-DkVrTKBL.js";import"./index-CVZ5iPEd.js";import"./useAnalytics-erY998KG.js";import"./Button-DexIF57F.js";import"./CardHeader-CI0GjbVb.js";import"./Separator-GDeTIUA_.js";import"./Separator-DW7Sd7_c.js";import"./CollectionBuilder-CVyZXGDc.js";import"./CardActions-D-pRFBpb.js";import"./BottomLink-BukU2vAG.js";import"./ArrowForward-C2Clpdiv.js";import"./Box-CDAQb1Ir.js";import"./styled-Dv3qYaTm.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
