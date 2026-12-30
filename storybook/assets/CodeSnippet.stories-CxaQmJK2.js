import{j as e}from"./iframe-C9QcaO5d.js";import{C as t}from"./CodeSnippet-B-0HjoPE.js";import{I as o}from"./InfoCard-DEnYWHJA.js";import"./preload-helper-PPVm8Dsz.js";import"./index-B4i52ooy.js";import"./CardContent-oQPad9Y5.js";import"./ErrorBoundary-Cp05H4Ch.js";import"./ErrorPanel-CmSBJGQz.js";import"./WarningPanel-D7AC_Vrc.js";import"./ExpandMore-CuUHFyWQ.js";import"./AccordionDetails-CJQa93G6.js";import"./index-B9sM2jn7.js";import"./Collapse-5h59_hxs.js";import"./MarkdownContent-CAmB5FJo.js";import"./makeStyles-B9LasxsH.js";import"./Grid-BVUOCUX5.js";import"./List-DjChAE2b.js";import"./ListContext-Cg0-GKDC.js";import"./ListItem-BXKGHotZ.js";import"./ListItemText-D1KwRXg4.js";import"./CopyTextButton-Bg99xr-f.js";import"./useCopyToClipboard-BFTUwpNU.js";import"./useMountedState-G5fxhfgL.js";import"./Tooltip-CzqNsP2V.js";import"./useObjectRef-GvX-OEme.js";import"./useOverlayTriggerState-Dsw7MKWB.js";import"./utils-J1hCKG7X.js";import"./filterDOMProps-Dbv_j07o.js";import"./openLink-zq1wqsa6.js";import"./number-CIqYPJTv.js";import"./I18nProvider-DOsbEO_j.js";import"./useFocusRing-cbLXyo-J.js";import"./useControlledState-CTfKET7W.js";import"./useTooltipTriggerState-BMHVBYHb.js";import"./animation-DErn53Pe.js";import"./useHover-Dg0OfThU.js";import"./ButtonIcon-DSpYx0kB.js";import"./Button-DfbCTugn.js";import"./Label-DwXWbOYq.js";import"./Hidden-Df02jfjO.js";import"./useLabel-BL9iOcGJ.js";import"./useLabels-CqidSK5T.js";import"./useButton-ShLGvW1K.js";import"./usePress-nj3VaQMO.js";import"./textSelection-teSazwNH.js";import"./getMetaValue-wVLxFFO5.js";import"./index-Df90B6oG.js";import"./LinkButton-tLfBV2XM.js";import"./Link-Bbmf4pwa.js";import"./lodash-BxTJAaMe.js";import"./useApp-B3wYpWKV.js";import"./index-D7fci6R7.js";import"./useAnalytics-D0fhlMSH.js";import"./Button-BnhrSuw7.js";import"./CardHeader-d4E0OrBt.js";import"./Separator-DX1DQk2o.js";import"./Separator-CCForbMA.js";import"./CollectionBuilder-CKY1-57B.js";import"./CardActions-C_HzVoYg.js";import"./BottomLink-jOJteJ6C.js";import"./ArrowForward-CTez-Ltw.js";import"./Box-CvMJCwNL.js";import"./styled-DivZehE1.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
