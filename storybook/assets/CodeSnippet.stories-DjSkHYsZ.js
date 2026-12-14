import{j as e}from"./iframe-C4SoTSOG.js";import{C as t}from"./CodeSnippet-Smolgcv-.js";import{I as o}from"./InfoCard-BIgtlsJd.js";import"./preload-helper-PPVm8Dsz.js";import"./index-pZ7yfnhk.js";import"./CardContent-B345r1vK.js";import"./ErrorBoundary-DQOpRpHZ.js";import"./ErrorPanel-2ruFmllv.js";import"./WarningPanel-BO7kitxk.js";import"./ExpandMore-Bo6CgkOz.js";import"./AccordionDetails-CiTAx1o0.js";import"./index-B9sM2jn7.js";import"./Collapse-JcMAdF0e.js";import"./MarkdownContent-EDns_ryR.js";import"./makeStyles-C5YmILod.js";import"./Grid-DagZbiyR.js";import"./List-BjfExLWR.js";import"./ListContext-KvsVxSIx.js";import"./ListItem-B0k8OQ6l.js";import"./ListItemText-D0b5btyj.js";import"./CopyTextButton-BYWaTxUI.js";import"./useCopyToClipboard-DQ4g_nBu.js";import"./useMountedState-DVHst2iu.js";import"./Tooltip-CX9LTRAl.js";import"./useObjectRef-B_ABXSrM.js";import"./useOverlayTriggerState-COu4nGz_.js";import"./utils-BlJL7LJd.js";import"./useFocusRing-DAI3fRj5.js";import"./number-CAbQVXR7.js";import"./I18nProvider-n1GlmX1O.js";import"./useControlledState-oGOLnJed.js";import"./useTooltipTriggerState-CEA8DfVJ.js";import"./animation-B753j-Er.js";import"./useHover-CrFJdZUW.js";import"./ButtonIcon-D_WP0432.js";import"./Button-C-Zv0qKj.js";import"./Label-CE8CXatf.js";import"./Hidden-CHpNLTyZ.js";import"./useLabel-_Hyy4RBr.js";import"./useLabels-Dfa6q-dz.js";import"./useButton-BH0m6SP3.js";import"./usePress-Bdnoh6bu.js";import"./textSelection-ClO6EZbP.js";import"./getMetaValue-DCF01JJa.js";import"./index-CSJ6xwMw.js";import"./LinkButton-BixVFTJ4.js";import"./Link-NdHrk9Tw.js";import"./lodash-TIqHiRPn.js";import"./useApp-CQC1Ahil.js";import"./index-DJHllSuw.js";import"./useAnalytics-BcGzQ_oV.js";import"./Button-BbbQ7rAd.js";import"./CardHeader-B8ysvf8U.js";import"./Divider-Cfq-RKzH.js";import"./CardActions-CiC2nIJ6.js";import"./BottomLink-CHX3DX3S.js";import"./ArrowForward-CT8ozAoN.js";import"./Box-4_FKlsTX.js";import"./styled-BZoj_5jb.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
