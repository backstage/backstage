import{j as e}from"./iframe-Czp0IO4u.js";import{C as t}from"./CodeSnippet-DYGI3zxT.js";import{I as o}from"./InfoCard-CpLc8ips.js";import"./preload-helper-PPVm8Dsz.js";import"./index-D7odr354.js";import"./CardContent-BTuhqDkr.js";import"./ErrorBoundary-DW1dzsVQ.js";import"./ErrorPanel-Dg1UlE8w.js";import"./WarningPanel-BBPgQyht.js";import"./ExpandMore-Cdszgsh2.js";import"./AccordionDetails-Brwq1j6L.js";import"./index-B9sM2jn7.js";import"./Collapse-gzjpQvKU.js";import"./MarkdownContent-Dtw2hQiW.js";import"./makeStyles-j7OK5hhA.js";import"./Grid-Bnrb_rn-.js";import"./List-CfYa4neU.js";import"./ListContext-BDGk_PGl.js";import"./ListItem-CnJplLoU.js";import"./ListItemText-BOkzHZQJ.js";import"./CopyTextButton-BfOrBt5h.js";import"./useCopyToClipboard-CxNhM-R7.js";import"./useMountedState-DBPI4aRi.js";import"./Tooltip-DT2e4Ir8.js";import"./useObjectRef-DXxi5bBR.js";import"./useOverlayTriggerState-BYuA4xMY.js";import"./utils-CbZ_h1rv.js";import"./filterDOMProps-ZnuvTNwl.js";import"./openLink-Tes_WLqJ.js";import"./number-BGtq3P2n.js";import"./I18nProvider-BRg3Om4T.js";import"./useFocusRing-DA2zG5Jq.js";import"./useControlledState-BSU4l54r.js";import"./useTooltipTriggerState-CkXnyrbY.js";import"./animation-B6ssBlDN.js";import"./useHover-C_LVEcsq.js";import"./ButtonIcon-DWGPJOuL.js";import"./Button-De9ZQQ7g.js";import"./Label-DLAdbHi7.js";import"./Hidden-CnT28KOj.js";import"./useLabel-DWgpaGaQ.js";import"./useLabels-CpRbVLON.js";import"./useButton-BeGr9lto.js";import"./usePress-5VLyKv4W.js";import"./textSelection-R1gNQ9Xd.js";import"./getMetaValue-Dt6yCD7g.js";import"./index-B4ewpTJW.js";import"./LinkButton-oe5mlhOY.js";import"./Link-C6jV1BTy.js";import"./lodash-BIiJb8PW.js";import"./useApp-CADgf7Cd.js";import"./index-7g8LZ60G.js";import"./useAnalytics-DCH-TnqQ.js";import"./Button-DeP1ph74.js";import"./CardHeader-2PH-Qwwl.js";import"./Separator-m2AgWUd4.js";import"./Separator-DTgbjAmd.js";import"./CollectionBuilder-DR00resc.js";import"./CardActions-BLSTo_uc.js";import"./BottomLink-a-2bP5Tp.js";import"./ArrowForward-83ShmsFM.js";import"./Box-CNFftkIK.js";import"./styled-DvpQmEJf.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
