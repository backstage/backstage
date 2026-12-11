import{j as e}from"./iframe-DxMl12f0.js";import{C as t}from"./CodeSnippet-DAq8h3r2.js";import{I as o}from"./InfoCard-DmC93JXs.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CYqPPhrx.js";import"./CardContent-5S12Pg80.js";import"./ErrorBoundary-DkXsjcNW.js";import"./ErrorPanel-B6O4JDLb.js";import"./WarningPanel-O5euDXFE.js";import"./ExpandMore-D35Yx9sU.js";import"./AccordionDetails-0xpdVhxf.js";import"./index-B9sM2jn7.js";import"./Collapse-CxMEEhG8.js";import"./MarkdownContent-BfH1gvvk.js";import"./makeStyles-44VFrbh_.js";import"./Grid-BCWxXTZ2.js";import"./List-C0rZ6yzV.js";import"./ListContext-BTWKkEel.js";import"./ListItem-B9dO6LJp.js";import"./ListItemText-C-E6HPYW.js";import"./CopyTextButton-kRS-gugY.js";import"./useCopyToClipboard-CplqSqE6.js";import"./useMountedState-B669mH9-.js";import"./Tooltip-DlwoqS5z.js";import"./useObjectRef-DkL9ubw7.js";import"./useOverlayTriggerState-DjuoS1Pd.js";import"./utils-3NL5k6MD.js";import"./useFocusRing-BUeBOB9T.js";import"./number-LN-ZkhTW.js";import"./I18nProvider-UDqz1BBj.js";import"./useControlledState-CB_Dp0WN.js";import"./useTooltipTriggerState-BgJ1Vo_J.js";import"./animation-C2Y7bT54.js";import"./useHover-9R4RWvxN.js";import"./ButtonIcon-WhgPGHf-.js";import"./Button-sP6EbfUV.js";import"./Label-DO3oNf8-.js";import"./Hidden-CNVj1O9n.js";import"./useLabel-BboIV_hU.js";import"./useLabels-zLztKJui.js";import"./useButton-qEEs7uYK.js";import"./usePress-DgtfUK3u.js";import"./textSelection-BT0jY6mz.js";import"./getMetaValue-0DfvLMPS.js";import"./index-B_F3XhPU.js";import"./LinkButton-D6FYDZwz.js";import"./Link-ogMhPh6a.js";import"./lodash-wqgD02MN.js";import"./useApp-BKUmT3mR.js";import"./index-nzz-P8v-.js";import"./useAnalytics-U1ULjY1C.js";import"./Button-Bf24mW1G.js";import"./CardHeader-Cagc26_x.js";import"./Divider-w3yAc4RN.js";import"./CardActions-C7qurAG7.js";import"./BottomLink-Dg-JDO5Y.js";import"./ArrowForward-CrLqSZqh.js";import"./Box-BC1HL3Ls.js";import"./styled-ONfHsp8i.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
