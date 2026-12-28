import{j as e}from"./iframe-CRjrwID-.js";import{C as t}from"./CodeSnippet-CZO4sIE9.js";import{I as o}from"./InfoCard-Cp-9lmta.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Ddt8zIMq.js";import"./CardContent-BFdkTz8Z.js";import"./ErrorBoundary-Vj7Jbfjd.js";import"./ErrorPanel-Dz7JShCq.js";import"./WarningPanel-Dr4SYDOJ.js";import"./ExpandMore-CagL4f0U.js";import"./AccordionDetails-2pjUDwVs.js";import"./index-B9sM2jn7.js";import"./Collapse-xOmTeuIM.js";import"./MarkdownContent-CRRSnjvi.js";import"./makeStyles-BFJc3IGj.js";import"./Grid-Dmk3TjEu.js";import"./List-CCGJPhUc.js";import"./ListContext-BgW5enBU.js";import"./ListItem-B7Ne2lEC.js";import"./ListItemText-CkfHmbXU.js";import"./CopyTextButton-yp-O_5JT.js";import"./useCopyToClipboard-Z2mNSYcz.js";import"./useMountedState-pbVqDaLp.js";import"./Tooltip-CdICTwb-.js";import"./useObjectRef-DbrC0llN.js";import"./useOverlayTriggerState-DAUsrPTD.js";import"./utils-DmQ-QJ-d.js";import"./filterDOMProps-CN8wdF8k.js";import"./openLink-C3dJP0L_.js";import"./number-avIWsyeU.js";import"./I18nProvider-BH6PJIns.js";import"./useFocusRing-NMPcwY3b.js";import"./useControlledState-DYeQ9Pdm.js";import"./useTooltipTriggerState-Cd12DUHo.js";import"./animation-DjhWjxb5.js";import"./useHover-CrD7AjFm.js";import"./ButtonIcon-DNv6Puo-.js";import"./Button-BIMGAQtv.js";import"./Label-B7Ys711R.js";import"./Hidden-6xcQ2Fas.js";import"./useLabel-Cilm6wZy.js";import"./useLabels-BTASKy6R.js";import"./useButton-D3eYqcq2.js";import"./usePress-B6xFr61S.js";import"./textSelection-D9Bt0O0c.js";import"./getMetaValue-BxwAhwpS.js";import"./index-CX9abcNl.js";import"./LinkButton-CpvEpc-z.js";import"./Link-CBfEz2I7.js";import"./lodash-CvF2oDok.js";import"./useApp-ChqQsVVK.js";import"./index-C34_sPrG.js";import"./useAnalytics-BwG52NMh.js";import"./Button-C2GQrg3k.js";import"./CardHeader-DyUiBeG7.js";import"./Separator-DNzgvLAm.js";import"./Separator-DkNgLydm.js";import"./CollectionBuilder-B0lg1k_0.js";import"./CardActions-DALCHqFW.js";import"./BottomLink-D1izmtFI.js";import"./ArrowForward-DAiVb9bI.js";import"./Box-9Fv7TauT.js";import"./styled-DvfUB9w5.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
