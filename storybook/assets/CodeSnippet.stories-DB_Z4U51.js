import{j as e}from"./iframe-DFggDLQ0.js";import{C as t}from"./CodeSnippet-CYTT0juu.js";import{I as o}from"./InfoCard-BWDc7awe.js";import"./preload-helper-PPVm8Dsz.js";import"./index-6b55QQco.js";import"./CardContent--xqGqjiT.js";import"./ErrorBoundary-f2jocrgw.js";import"./ErrorPanel-BjHjfN91.js";import"./WarningPanel-D4h0WDB-.js";import"./ExpandMore-DODbHxVS.js";import"./AccordionDetails-Bj17AIJe.js";import"./index-B9sM2jn7.js";import"./Collapse-DrwPMBYt.js";import"./MarkdownContent-bDYKoZp2.js";import"./makeStyles-B3B_UzSr.js";import"./Grid-D6g8TUk8.js";import"./List-CvgGnR9H.js";import"./ListContext-DNiX80zx.js";import"./ListItem-CelnymNa.js";import"./ListItemText-7o3KYGAm.js";import"./CopyTextButton-BK7OKbqh.js";import"./useCopyToClipboard-BS1W5s5o.js";import"./useMountedState-CsoZlXxs.js";import"./Tooltip-gmR7BML3.js";import"./useObjectRef-LOFLeKVf.js";import"./useOverlayTriggerState-Bb-uIT7W.js";import"./utils-BDeqIYzX.js";import"./filterDOMProps-DsciZ2qO.js";import"./openLink-Du8f0m7Z.js";import"./number-BV21aUUQ.js";import"./I18nProvider-By0Dn4kf.js";import"./useFocusRing-BC2_2NH6.js";import"./useControlledState-MG1RLIL1.js";import"./useTooltipTriggerState-DyqGvvyl.js";import"./animation-C6nsvywv.js";import"./useHover-7tp7dFT9.js";import"./ButtonIcon-u1_Kt-B9.js";import"./Button-BXPiNuur.js";import"./Label-D885-jyb.js";import"./Hidden-DUewrXHX.js";import"./useLabel-d-scpnUk.js";import"./useLabels-C6mJ--EZ.js";import"./useButton-g4upYRTc.js";import"./usePress-CaH8MoJJ.js";import"./textSelection-Dpf8aiEl.js";import"./getMetaValue-Bp1S9QOC.js";import"./index-B0fvM41_.js";import"./LinkButton-BgolbaSE.js";import"./Link-DIMVRPlg.js";import"./lodash-CFW3AhC0.js";import"./useApp-CEsrOti5.js";import"./index-CXPztUnl.js";import"./useAnalytics-M_plqdMz.js";import"./Button-BhcJX1Ff.js";import"./CardHeader-Dm8bUhk3.js";import"./Separator-woDRO3P4.js";import"./Separator-DP5cIbnJ.js";import"./CollectionBuilder-DPlFf1zz.js";import"./CardActions-DmdZlxVy.js";import"./BottomLink-Da8zi3VA.js";import"./ArrowForward-CvLbU9KH.js";import"./Box-Dy7bpnW8.js";import"./styled-DnyVBEdI.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
