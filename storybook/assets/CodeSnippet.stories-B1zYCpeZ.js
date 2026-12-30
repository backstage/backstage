import{j as e}from"./iframe-C4wVI7WI.js";import{C as t}from"./CodeSnippet-BE5tEVNC.js";import{I as o}from"./InfoCard-Bdo5VbfB.js";import"./preload-helper-PPVm8Dsz.js";import"./index-NkY_ynQ8.js";import"./CardContent-BliYTw2A.js";import"./ErrorBoundary-D23-JIvn.js";import"./ErrorPanel-DSc_kCGJ.js";import"./WarningPanel-DQ6DFDv2.js";import"./ExpandMore-qupHDX_r.js";import"./AccordionDetails-BfAd8j2v.js";import"./index-B9sM2jn7.js";import"./Collapse-D9xp4bdC.js";import"./MarkdownContent-PotfRY7_.js";import"./makeStyles-iMECJnm3.js";import"./Grid-B1iFVq5z.js";import"./List-Bz1vPQHx.js";import"./ListContext-tfaB7FmM.js";import"./ListItem-D9KNCdYQ.js";import"./ListItemText-DaJbmZef.js";import"./CopyTextButton-C3JPyEkh.js";import"./useCopyToClipboard-BXKcxLp0.js";import"./useMountedState-BUMTQDvD.js";import"./Tooltip-D4ToefRZ.js";import"./useObjectRef-uwqfHyYc.js";import"./useOverlayTriggerState-5-7jNnAA.js";import"./utils-ewblzD25.js";import"./filterDOMProps-QGhhLGBE.js";import"./openLink-DZkKvTMJ.js";import"./number-CgCjwInV.js";import"./I18nProvider-CFzOFQI9.js";import"./useFocusRing-DMYPntq8.js";import"./useControlledState-CYDoXxhW.js";import"./useTooltipTriggerState-DfKSR75U.js";import"./animation-Dh_QJ25h.js";import"./useHover-o6TVWPXr.js";import"./ButtonIcon-D89gsOXv.js";import"./Button-TT-I6jga.js";import"./Label-o5WVDWpp.js";import"./Hidden-bWly5PMe.js";import"./useLabel-DmJkFqqm.js";import"./useLabels-CwIOiY75.js";import"./useButton-BjcXbmug.js";import"./usePress-DMTKYoWY.js";import"./textSelection-pahAuIJv.js";import"./getMetaValue-kpcALUvU.js";import"./index-DNYkB6fS.js";import"./LinkButton-BXQsDdkP.js";import"./Link-XnWH8fCc.js";import"./lodash-CigJWeEn.js";import"./useApp-Cj29DGJo.js";import"./index-B1HG6wYE.js";import"./useAnalytics-B03YpC9o.js";import"./Button-DvClvnYm.js";import"./CardHeader-B5DnBkUi.js";import"./Separator-DtL_Hm6U.js";import"./Separator-IroVc6Qf.js";import"./CollectionBuilder-WGPjDjFN.js";import"./CardActions-Bxx6j1tI.js";import"./BottomLink-C3JSreEb.js";import"./ArrowForward-CbLOTXyu.js";import"./Box-BPvSxl3Z.js";import"./styled-BBmScHmt.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
