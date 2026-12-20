import{j as e}from"./iframe-DXvAtda5.js";import{C as t}from"./CodeSnippet-DZ5MpYit.js";import{I as o}from"./InfoCard-goR4iuJl.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CO3KnoaW.js";import"./CardContent-CT8Ys16q.js";import"./ErrorBoundary-j2QBYF6a.js";import"./ErrorPanel-ezAyHCyb.js";import"./WarningPanel-75PS-7HL.js";import"./ExpandMore-Ci3EdEOR.js";import"./AccordionDetails-CcZBDLMp.js";import"./index-B9sM2jn7.js";import"./Collapse-CZQBfJ1p.js";import"./MarkdownContent-B_O3WEa9.js";import"./makeStyles-CySbGGyK.js";import"./Grid-C91OTGur.js";import"./List-Do5FOnMl.js";import"./ListContext-RaZA6zKo.js";import"./ListItem-B6wj7y7m.js";import"./ListItemText-ByFjVAR7.js";import"./CopyTextButton-Zz0FX3kI.js";import"./useCopyToClipboard-m1i7QUb9.js";import"./useMountedState-BUGUC0sn.js";import"./Tooltip-Dwfg9vJi.js";import"./useObjectRef-wHoPpimG.js";import"./useOverlayTriggerState-C5fuY462.js";import"./utils-Bga1-uOR.js";import"./filterDOMProps-DzeXo6cy.js";import"./openLink-Da7g8WYq.js";import"./number-DcfOZPCE.js";import"./I18nProvider-B8bvFX8m.js";import"./useFocusRing-BGrHBbr3.js";import"./useControlledState-CIId-_T-.js";import"./useTooltipTriggerState-BaOF8nXi.js";import"./animation-sOgxvxwc.js";import"./useHover-qlqx_1DC.js";import"./ButtonIcon-DwwYI9Zc.js";import"./Button-X6elNmXA.js";import"./Label-BSRKOKld.js";import"./Hidden-DhrdMs0X.js";import"./useLabel-heqvPofe.js";import"./useLabels-Dzaf_Ys2.js";import"./useButton-DseO0ZLt.js";import"./usePress-BEZxqAJw.js";import"./textSelection-BZHo5VIM.js";import"./getMetaValue-D1gcLit6.js";import"./index-fjc1K7Qq.js";import"./LinkButton-aHe6D-V3.js";import"./Link-CVXmweTr.js";import"./lodash-Ds0cQHE3.js";import"./useApp-wlKBKes5.js";import"./index-C3tlpsOn.js";import"./useAnalytics-CGlkznGd.js";import"./Button-5o1f-0MM.js";import"./CardHeader-qXWu2zDX.js";import"./Separator-DcxtKJlx.js";import"./Separator-D1TuKt7w.js";import"./CollectionBuilder-D_YEq4sd.js";import"./CardActions-BEWTAiPa.js";import"./BottomLink-AXLJdMuA.js";import"./ArrowForward-DZeg_SeG.js";import"./Box-CcibeTVJ.js";import"./styled-B61rYsDH.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
