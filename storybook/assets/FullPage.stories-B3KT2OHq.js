import{aE as x,r as b,aF as f,j as e,p as P}from"./iframe-BQijJ9-k.js";import{T as y}from"./TestRouter-DHejMsMX.js";import{P as l}from"./PluginHeader-DTBLp_Fj.js";import{C as p}from"./Container-DyuHytGW.js";import{T as t}from"./Text-B12bciYE.js";import{B as j}from"./BUIProvider-BDKuD02b.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DC4ICdv5.js";import"./index-BXTg2Gdz.js";import"./utils-yf_V4vf2.js";import"./useObjectRef-Bj0NYKXY.js";import"./useCollection-BH_cICCy.js";import"./CollectionBuilder-DPAV4WLi.js";import"./filterDOMProps-CGFj5bSJ.js";import"./openLink-DedvWc5P.js";import"./Hidden-94En2gfb.js";import"./keyboard-CG4FtGqb.js";import"./getMetaValue-yeooMvCv.js";import"./FocusScope-DeyTBGY2.js";import"./useEvent-Td0jysE3.js";import"./useFocusRing-64vOhNoL.js";import"./I18nProvider-CFeBLniN.js";import"./usePress-DQAdJR8p.js";import"./textSelection-C-JZZyz_.js";import"./useControlledState-Bk2X0dYt.js";import"./Link-BlMUfi0F.js";import"./useLink-Dt1VotqG.js";import"./useHover-BOfuEraN.js";import"./useLocalizedStringFormatter-SklBqRCO.js";import"./Button-lyXAZNqR.js";import"./Label-R4P5q3yg.js";import"./useLabel-DTcPSjUS.js";import"./useLabels-DmcuRGG6.js";import"./number-DYNl-le8.js";import"./useButton-CbhGrxtC.js";import"./Menu-BiN8gpWC.js";import"./Autocomplete-DDvJ8X4E.js";import"./useLoadMoreSentinel-DFIhcNE0.js";import"./Input-C_zcy0BL.js";import"./ListBox-DnsknXPW.js";import"./SelectionIndicator-B8hmLKo0.js";import"./Separator-7rOiMtGd.js";import"./Text-CjlfHrEA.js";import"./useListState-DIB9zZPA.js";import"./Dialog-BbYtlcr9.js";import"./Heading-6VRJVUAN.js";import"./useOverlayTriggerState-CEidx8x4.js";import"./VisuallyHidden-CyZp66nJ.js";import"./animation-rAb3qa-p.js";import"./SearchField-CFwh9dcO.js";import"./FieldError-BDFAfB9v.js";import"./Form-BtTJ14jK.js";import"./useFormValidation-Dv6BjgY0.js";import"./useTextField-BHRZiyzt.js";import"./useField-DrDyU4xN.js";import"./useFormReset-tQ6hd5Bl.js";import"./Virtualizer-R4eqqBkj.js";import"./useFilter-BjQuGyEc.js";import"./getNodeText-CgSisMo1.js";import"./BUIRoutingProvider-Dcp5pTM5.js";import"./Link-DRUH9ICX.js";import"./Tooltip-BJSBYaxn.js";import"./useTooltipTriggerState-CFQeZpfS.js";import"./VisuallyHidden-tTxgEzgs.js";import"./Tabs-Ba8uVUrs.js";import"./useHasTabbableChild-B6TtT2Ef.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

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
