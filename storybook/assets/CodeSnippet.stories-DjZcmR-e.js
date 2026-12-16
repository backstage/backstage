import{j as e}from"./iframe-CzZVRZU0.js";import{C as t}from"./CodeSnippet-BEFdZomJ.js";import{I as o}from"./InfoCard-BEACchBw.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Du2s5goI.js";import"./CardContent-D_tXU8NY.js";import"./ErrorBoundary-DlfaPdT4.js";import"./ErrorPanel-M7Vcs7rR.js";import"./WarningPanel-DUrXwcji.js";import"./ExpandMore-Zrumut7S.js";import"./AccordionDetails-NsW3MJgO.js";import"./index-B9sM2jn7.js";import"./Collapse-BLchmFJN.js";import"./MarkdownContent-BAfkhj91.js";import"./makeStyles-Bc5iCsiz.js";import"./Grid-BqTtxVi1.js";import"./List-DL7a-7xc.js";import"./ListContext-DkwedvKu.js";import"./ListItem-CRHgtt6w.js";import"./ListItemText-D5APogoC.js";import"./CopyTextButton-ZcLDFCl2.js";import"./useCopyToClipboard-DT7hi7f1.js";import"./useMountedState-j84ZLgUm.js";import"./Tooltip-BwIx5fV4.js";import"./useObjectRef-89ppGZMi.js";import"./useOverlayTriggerState-DqQt096m.js";import"./utils-DZzIAWh6.js";import"./filterDOMProps-B6383Y8d.js";import"./openLink-DRaBfkjW.js";import"./number-oT2UwiDS.js";import"./I18nProvider-B_1hUxlj.js";import"./useFocusRing-B2jgP_4t.js";import"./useControlledState-C9eLga7j.js";import"./useTooltipTriggerState--TWGVwtN.js";import"./animation-Cm0ykHih.js";import"./useHover-Cyo48DyX.js";import"./ButtonIcon-DalWThLR.js";import"./Button-BR51T3hZ.js";import"./Label-BK92ZW1H.js";import"./Hidden-CfnUyM6O.js";import"./useLabel-BfCeF3Og.js";import"./useLabels-CPcf_iMk.js";import"./useButton-BxptkFSH.js";import"./usePress-DW0hSUIG.js";import"./textSelection-COJG_F_x.js";import"./getMetaValue-BkI76IN5.js";import"./index-YyiY8xHO.js";import"./LinkButton-CM2yLfxI.js";import"./Link-BiJNgK-v.js";import"./lodash-Ft_0oI1_.js";import"./useApp-nSd7fgbE.js";import"./index-pZYksnOW.js";import"./useAnalytics-DgBZVcH9.js";import"./Button-BRDLZs1X.js";import"./CardHeader-C20t3baa.js";import"./Separator-DCsflUKx.js";import"./Separator-Dd1hHbDj.js";import"./CollectionBuilder-Cdg4Dyyc.js";import"./CardActions-ujLn5Fo1.js";import"./BottomLink-SLVcbMKt.js";import"./ArrowForward-PuUVno50.js";import"./Box-CVnXsMDC.js";import"./styled-DRE1PaC8.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
