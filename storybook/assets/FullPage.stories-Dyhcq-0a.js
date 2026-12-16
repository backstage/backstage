import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-CzZVRZU0.js";import{T as y}from"./TestRouter-Dn0y_k0l.js";import{P as l}from"./PluginHeader-BKjTHHXA.js";import{C as p}from"./Container-xI7kf9RQ.js";import{T as t}from"./Text-DMvIJ8Kz.js";import{B as j}from"./BUIProvider-Bb_6HSyR.js";import"./preload-helper-PPVm8Dsz.js";import"./index-pZYksnOW.js";import"./index-YyiY8xHO.js";import"./utils-DZzIAWh6.js";import"./useObjectRef-89ppGZMi.js";import"./useCollection-DKlDHvRJ.js";import"./CollectionBuilder-Cdg4Dyyc.js";import"./filterDOMProps-B6383Y8d.js";import"./openLink-DRaBfkjW.js";import"./Hidden-CfnUyM6O.js";import"./keyboard-Cwxaexf1.js";import"./getMetaValue-BkI76IN5.js";import"./FocusScope-CHrmJP_i.js";import"./useEvent-CPuBRcFg.js";import"./useFocusRing-B2jgP_4t.js";import"./I18nProvider-B_1hUxlj.js";import"./usePress-DW0hSUIG.js";import"./textSelection-COJG_F_x.js";import"./useControlledState-C9eLga7j.js";import"./Link-B7obGUOt.js";import"./useLink-HUP6JPDy.js";import"./useHover-Cyo48DyX.js";import"./useLocalizedStringFormatter-CWCoYjmq.js";import"./Button-BR51T3hZ.js";import"./Label-BK92ZW1H.js";import"./useLabel-BfCeF3Og.js";import"./useLabels-CPcf_iMk.js";import"./number-oT2UwiDS.js";import"./useButton-BxptkFSH.js";import"./Menu-qy1VtbZ0.js";import"./Autocomplete-BpuYjQDT.js";import"./useLoadMoreSentinel-Dh7Aq3sS.js";import"./Input-BPVCoMtl.js";import"./ListBox-8Dfe_Iho.js";import"./SelectionIndicator-DMk84shN.js";import"./Separator-Dd1hHbDj.js";import"./Text-DpKbUHzE.js";import"./useListState-CEJjy1ii.js";import"./Dialog-DYk80U4C.js";import"./Heading-DA0g6syl.js";import"./useOverlayTriggerState-DqQt096m.js";import"./VisuallyHidden-c3O7gVa7.js";import"./animation-Cm0ykHih.js";import"./SearchField-D7-K6yFp.js";import"./FieldError-BMa8oAnD.js";import"./Form-0kPJ4PGr.js";import"./useFormValidation-FH_BCTO6.js";import"./useTextField-C_Yi-0WY.js";import"./useField-CTTB1jZe.js";import"./useFormReset-C10R9QET.js";import"./Virtualizer-B1yyufxw.js";import"./useFilter-HfcRa_vw.js";import"./getNodeText-C652NITt.js";import"./BUIRoutingProvider-oc5cuWqF.js";import"./Link-CsB-QUW7.js";import"./Tooltip-BwIx5fV4.js";import"./useTooltipTriggerState--TWGVwtN.js";import"./VisuallyHidden-DIMYOMeR.js";import"./Tabs-CBi1iYZb.js";import"./useHasTabbableChild-UpKL5_Vp.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const Ee=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,Ee as __namedExportsOrder};
