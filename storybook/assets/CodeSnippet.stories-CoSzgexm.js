import{j as e}from"./iframe-CTv_ThWl.js";import{C as t}from"./CodeSnippet-D6ysBVaP.js";import{I as o}from"./InfoCard-BhV2O-3Y.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Dh_ZEezr.js";import"./CardContent-DZdYHAoz.js";import"./ErrorBoundary-D-xbJ-ro.js";import"./ErrorPanel-BjhlPbxu.js";import"./WarningPanel-CsHeGbJ-.js";import"./ExpandMore-CVY-ohjp.js";import"./AccordionDetails-CYTOEoQv.js";import"./index-B9sM2jn7.js";import"./Collapse-Ow-2dySQ.js";import"./MarkdownContent-DqGIeG7x.js";import"./makeStyles-DzG88Ucq.js";import"./Grid-BDADJcHC.js";import"./List-BmlWNRA2.js";import"./ListContext-Sjyifkji.js";import"./ListItem-iTqZV_Bz.js";import"./ListItemText-BrAM3xF6.js";import"./CopyTextButton-DZuRz5uo.js";import"./useCopyToClipboard-Cs51jKAf.js";import"./useMountedState-Dvq4kyu9.js";import"./Tooltip-8fuxmkcI.js";import"./useObjectRef-BqhUOl2T.js";import"./useOverlayTriggerState-DVLGRdsO.js";import"./utils-DFtPqwza.js";import"./useFocusRing-x6gNxpEG.js";import"./number-KVwPX_L5.js";import"./I18nProvider-DHc0m-Xj.js";import"./useControlledState-CkN4iPZj.js";import"./useTooltipTriggerState-CBG7DxfX.js";import"./animation-Cdojz8Xp.js";import"./useHover-CIyqVL-0.js";import"./ButtonIcon-B2FTMp-N.js";import"./Button-CIkDFgRD.js";import"./Label-S_keZ4tA.js";import"./Hidden-BbcvXWe8.js";import"./useLabel-CB8v1dV4.js";import"./useLabels-BF7nFqCN.js";import"./useButton-D5FbBPqB.js";import"./usePress-KH4SPP2C.js";import"./textSelection-C-XN40PG.js";import"./getMetaValue-BQS3TXIf.js";import"./index-B4BWNHky.js";import"./LinkButton-BOo9qfEq.js";import"./Link-DPoQWp8b.js";import"./lodash-C9IH0Co_.js";import"./useApp-CbsNAgy-.js";import"./index-DeQzmwkl.js";import"./useAnalytics-DamcfwoQ.js";import"./Button-U7z6A-dj.js";import"./CardHeader-BkYQCjbC.js";import"./Divider-DIaAFL32.js";import"./CardActions-DnMAICEN.js";import"./BottomLink-6sYeW2nv.js";import"./ArrowForward-DDGZNpVG.js";import"./Box-BEmMSWtu.js";import"./styled-DIqKfoe5.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
