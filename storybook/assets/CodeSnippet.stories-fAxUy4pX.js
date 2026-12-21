import{j as e}from"./iframe-BtvOo3VJ.js";import{C as t}from"./CodeSnippet-DLUKJTDO.js";import{I as o}from"./InfoCard-CrU7Y3-O.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BxIQf1PS.js";import"./CardContent-DeTMg5Rl.js";import"./ErrorBoundary-BjIRtQ-V.js";import"./ErrorPanel-BJInRRho.js";import"./WarningPanel-BKprCLBC.js";import"./ExpandMore-MN1VmlY7.js";import"./AccordionDetails-CA-zSinN.js";import"./index-B9sM2jn7.js";import"./Collapse-QCUxA_52.js";import"./MarkdownContent-D61HB3Xn.js";import"./makeStyles-DjdqxF1h.js";import"./Grid-bbspS7Yu.js";import"./List-BKaInF8G.js";import"./ListContext-yu5jyXor.js";import"./ListItem-DJzclcwB.js";import"./ListItemText-5UTbDnM5.js";import"./CopyTextButton-DN7gRREM.js";import"./useCopyToClipboard-Bf1TlcUk.js";import"./useMountedState-CuBZjg5F.js";import"./Tooltip-DxMg-KmR.js";import"./useObjectRef-DoQiTI_Y.js";import"./useOverlayTriggerState-ByoJ5Jcx.js";import"./utils-EfuOING2.js";import"./filterDOMProps-QA-AE9bE.js";import"./openLink-B4sF6Lbl.js";import"./number-nhn5OECu.js";import"./I18nProvider-2tNwmpId.js";import"./useFocusRing-UNBL1K6_.js";import"./useControlledState-Bussyi8Z.js";import"./useTooltipTriggerState-D_dQ6Maq.js";import"./animation-CMtB52UL.js";import"./useHover-BoxDAK9q.js";import"./ButtonIcon-B4hmXjD7.js";import"./Button-B949pR6m.js";import"./Label-DPNFIRgD.js";import"./Hidden-eHX5Bj47.js";import"./useLabel-CxKLn0mw.js";import"./useLabels-2pl0wiky.js";import"./useButton-DU8e_D9v.js";import"./usePress-CS85Dfaa.js";import"./textSelection-DeRxzHHU.js";import"./getMetaValue-Ciie50y4.js";import"./index-Bg82LqBH.js";import"./LinkButton-BsUL2WrK.js";import"./Link-DuzQegch.js";import"./lodash-D86qO5CC.js";import"./useApp-BlgU15Pb.js";import"./index-CRhF2GZ1.js";import"./useAnalytics-CweZcKfC.js";import"./Button-BNIpgTxy.js";import"./CardHeader-CaCc0js4.js";import"./Separator-DV197H8X.js";import"./Separator-DuKEds9l.js";import"./CollectionBuilder-CFyXoM7A.js";import"./CardActions-Djsdcz0m.js";import"./BottomLink-C-K71U5P.js";import"./ArrowForward-tZmH3RAa.js";import"./Box-BjWU-mET.js";import"./styled-Bb6o9QIt.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
