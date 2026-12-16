import{j as e}from"./iframe-b-099oUY.js";import{C as t}from"./CodeSnippet-P-KShBlZ.js";import{I as o}from"./InfoCard-CvTnXwyW.js";import"./preload-helper-PPVm8Dsz.js";import"./index-C3PzfHZq.js";import"./CardContent-DtO1zK7o.js";import"./ErrorBoundary-BAqRf6SB.js";import"./ErrorPanel-DzZxiI1F.js";import"./WarningPanel-83ag-J5e.js";import"./ExpandMore-HR2SiKQx.js";import"./AccordionDetails-C4yLOtRk.js";import"./index-B9sM2jn7.js";import"./Collapse-B4fJSJKl.js";import"./MarkdownContent-DyvzZSt7.js";import"./makeStyles-nA4O9eDo.js";import"./Grid-OGU4AuxV.js";import"./List-EeozQLm1.js";import"./ListContext-DexBsrCf.js";import"./ListItem-DuE5etL6.js";import"./ListItemText-CwR6rwnV.js";import"./CopyTextButton-C_ctjEo-.js";import"./useCopyToClipboard-B2W9BhC5.js";import"./useMountedState-D5odrCO1.js";import"./Tooltip-BNCfdWoF.js";import"./useObjectRef-_cdZxeHN.js";import"./useOverlayTriggerState-Xy90ppLo.js";import"./utils-BcZOjE46.js";import"./filterDOMProps-BvJXCKk3.js";import"./openLink-CkS9OkJI.js";import"./number-D6TiGdqC.js";import"./I18nProvider-WUSs6ely.js";import"./useFocusRing-DbrzlkJ5.js";import"./useControlledState-DvSs12Vx.js";import"./useTooltipTriggerState-Bhp3BxX8.js";import"./animation-CUwLXcdR.js";import"./useHover-BrchwSoU.js";import"./ButtonIcon-CM-TJ3fY.js";import"./Button-Bv1Wc5wI.js";import"./Label-BpceP1C4.js";import"./Hidden-MtBgmG93.js";import"./useLabel-CzpsDhnF.js";import"./useLabels-8WjaigwA.js";import"./useButton-DCNMhMhO.js";import"./usePress-DwJdzKr6.js";import"./textSelection-f2as41uh.js";import"./getMetaValue-5TgIQIFF.js";import"./index-DCxf5UiJ.js";import"./LinkButton-BJlBZvyd.js";import"./Link-M6rUis4h.js";import"./lodash-BeFDzT7c.js";import"./useApp-CTv_aIDl.js";import"./index-BXF8Aip-.js";import"./useAnalytics-BGNytMQe.js";import"./Button-D1Ds11MS.js";import"./CardHeader-CR6-iwiz.js";import"./Separator-BzfQ-Q9f.js";import"./Separator-B1TOG1Ro.js";import"./CollectionBuilder-CZJJtjVk.js";import"./CardActions-C7F41GLd.js";import"./BottomLink-DHBS8s3w.js";import"./ArrowForward-BuDV2AZj.js";import"./Box-D9XveD31.js";import"./styled-DFOIeRYe.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
