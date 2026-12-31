import{j as e}from"./iframe-CwWUWm1g.js";import{C as t}from"./CodeSnippet-C-H7UQlo.js";import{I as o}from"./InfoCard-Dv9rh4xd.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BDdHohtE.js";import"./CardContent-C2sFaMlt.js";import"./ErrorBoundary-BiKoQ6ob.js";import"./ErrorPanel-BH5lWkBB.js";import"./WarningPanel-3Hdl0yMu.js";import"./ExpandMore-RZv72-NC.js";import"./AccordionDetails-Z6CPz9dt.js";import"./index-B9sM2jn7.js";import"./Collapse-CP5TNAX_.js";import"./MarkdownContent-hGl_0nfm.js";import"./makeStyles-KYUPvA0v.js";import"./Grid-i-4XhruL.js";import"./List-WELcCygH.js";import"./ListContext-E7U20hRO.js";import"./ListItem-DUNqA_LU.js";import"./ListItemText-DR-6Mnxk.js";import"./CopyTextButton-ksCXLrnJ.js";import"./useCopyToClipboard-BfhUWmgD.js";import"./useMountedState-C7FyJObX.js";import"./Tooltip-CjgAJXdm.js";import"./useObjectRef-C68pJqtT.js";import"./useOverlayTriggerState-CWd1fJH4.js";import"./utils-D7nbKrI_.js";import"./filterDOMProps-1jJ--V1S.js";import"./openLink-Cbxvl05r.js";import"./number-Dh88PPGK.js";import"./I18nProvider-TPxM0BmI.js";import"./useFocusRing-G-yx658D.js";import"./useControlledState-DAmgUGCS.js";import"./useTooltipTriggerState-BU15ORw4.js";import"./animation-BX7KC8Qw.js";import"./useHover-Dh4ML6J6.js";import"./ButtonIcon-DclhHXHa.js";import"./Button-DN4is_lb.js";import"./Label-DthpEucm.js";import"./Hidden-BUGSwUl5.js";import"./useLabel-T72Tfjzj.js";import"./useLabels-BoECRFNF.js";import"./useButton-VDOwvPy8.js";import"./usePress-B3Nb7-uj.js";import"./textSelection-CA3al4w7.js";import"./getMetaValue-C3VdDk0h.js";import"./index-BPbKNnGu.js";import"./LinkButton-BiWvh1p-.js";import"./Link-DnzZ0Y3K.js";import"./lodash-BdiBT-R6.js";import"./useApp-3SkXNntr.js";import"./index-C2_WtRPq.js";import"./useAnalytics-BGX4IF7B.js";import"./Button-oyn-zGUA.js";import"./CardHeader-k7RsbKsn.js";import"./Separator-CmLus0Zd.js";import"./Separator-BDd1c6Os.js";import"./CollectionBuilder-DMGXgG0x.js";import"./CardActions-B-agUb-5.js";import"./BottomLink-argdMm9C.js";import"./ArrowForward-C5VCQBVA.js";import"./Box-BT7us7bQ.js";import"./styled-Ci2gZWav.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
